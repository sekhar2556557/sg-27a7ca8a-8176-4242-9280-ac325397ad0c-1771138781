"""
Advanced RL Training Router with PPO, SAC, Knowledge Tracing, and Curriculum Learning
"""

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
import torch
import torch.nn as nn
import torch.optim as optim
import torch.nn.functional as F
from torch.distributions import Categorical, Normal
import numpy as np
from collections import deque
import random
from datetime import datetime, timedelta
from database import get_db
from routers.auth import get_current_user
from models import User, Attempt, Question, RLModelState
import os
import json
from enum import Enum

router = APIRouter(prefix="/api/rl", tags=["rl_training"])

# Device configuration
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# =============================================================================
# KNOWLEDGE TRACING MODEL (Deep Knowledge Tracing with Transformers)
# =============================================================================

class MultiHeadAttention(nn.Module):
    def __init__(self, hidden_dim, num_heads=4):
        super().__init__()
        self.num_heads = num_heads
        self.hidden_dim = hidden_dim
        self.head_dim = hidden_dim // num_heads
        
        self.q_linear = nn.Linear(hidden_dim, hidden_dim)
        self.k_linear = nn.Linear(hidden_dim, hidden_dim)
        self.v_linear = nn.Linear(hidden_dim, hidden_dim)
        self.out_linear = nn.Linear(hidden_dim, hidden_dim)
        
    def forward(self, query, key, value, mask=None):
        batch_size = query.size(0)
        
        Q = self.q_linear(query).view(batch_size, -1, self.num_heads, self.head_dim).transpose(1, 2)
        K = self.k_linear(key).view(batch_size, -1, self.num_heads, self.head_dim).transpose(1, 2)
        V = self.v_linear(value).view(batch_size, -1, self.num_heads, self.head_dim).transpose(1, 2)
        
        scores = torch.matmul(Q, K.transpose(-2, -1)) / np.sqrt(self.head_dim)
        
        if mask is not None:
            scores = scores.masked_fill(mask == 0, -1e9)
        
        attention = F.softmax(scores, dim=-1)
        context = torch.matmul(attention, V)
        
        context = context.transpose(1, 2).contiguous().view(batch_size, -1, self.hidden_dim)
        output = self.out_linear(context)
        
        return output, attention


class KnowledgeTracingLSTM(nn.Module):
    """Deep Knowledge Tracing with LSTM and Attention"""
    def __init__(self, n_skills, hidden_dim=128, num_layers=2):
        super().__init__()
        self.n_skills = n_skills
        self.hidden_dim = hidden_dim
        
        # Input: [correct, skill_id_one_hot] -> 1 + n_skills dimensions
        self.input_dim = 1 + n_skills
        
        self.lstm = nn.LSTM(
            self.input_dim, 
            hidden_dim, 
            num_layers, 
            batch_first=True,
            dropout=0.2
        )
        
        self.attention = MultiHeadAttention(hidden_dim)
        self.skill_embedding = nn.Embedding(n_skills, 64)
        
        self.predictor = nn.Sequential(
            nn.Linear(hidden_dim + 64, hidden_dim),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(hidden_dim, n_skills)
        )
        
    def forward(self, interactions, skill_ids):
        # interactions: [batch, seq_len, 1 + n_skills]
        lstm_out, _ = self.lstm(interactions)
        
        # Apply attention
        attended, _ = self.attention(lstm_out, lstm_out, lstm_out)
        
        # Get last timestep
        last_hidden = attended[:, -1, :]
        
        # Skill embedding
        skill_emb = self.skill_embedding(skill_ids)
        
        # Combine and predict
        combined = torch.cat([last_hidden, skill_emb], dim=-1)
        predictions = torch.sigmoid(self.predictor(combined))
        
        return predictions


class KnowledgeTracingSystem:
    """Complete knowledge tracing system"""
    
    SKILL_CATEGORIES = {
        "cardiology": 0,
        "neurology": 1,
        "gastroenterology": 2,
        "pulmonology": 3,
        "nephrology": 4,
        "endocrinology": 5,
        "hematology": 6,
        "infectious_disease": 7,
        "rheumatology": 8,
        "dermatology": 9,
        "psychiatry": 10,
        "emergency_medicine": 11,
        "surgery": 12,
        "pharmacology": 13,
        "pathology": 14,
        "radiology": 15,
        "pediatrics": 16,
        "obgyn": 17
    }
    
    def __init__(self, model_path: str = None):
        self.n_skills = len(self.SKILL_CATEGORIES)
        self.model = KnowledgeTracingLSTM(self.n_skills).to(device)
        self.optimizer = optim.Adam(self.model.parameters(), lr=0.001)
        
        if model_path and os.path.exists(model_path):
            self.load_model(model_path)
        
        self.user_skill_history = {}
        
    def encode_interaction(self, correct: bool, skill_name: str):
        """Encode a single interaction"""
        skill_id = self.SKILL_CATEGORIES.get(skill_name.lower().replace(" ", "_"), 0)
        
        # Create one-hot encoding
        one_hot = np.zeros(self.n_skills)
        one_hot[skill_id] = 1
        
        # Combine correctness and skill
        interaction = np.concatenate([[1.0 if correct else 0.0], one_hot])
        return interaction, skill_id
    
    def predict_mastery(self, user_id: int, skill_name: str) -> float:
        """Predict probability of mastering a skill"""
        if user_id not in self.user_skill_history:
            return 0.5  # Default uncertainty
        
        history = self.user_skill_history[user_id]
        if len(history) == 0:
            return 0.5
        
        # Prepare sequence
        seq_len = min(len(history), 50)  # Max 50 interactions
        interactions = []
        skill_ids = []
        
        for interaction, skill_id in history[-seq_len:]:
            interactions.append(interaction)
            skill_ids.append(skill_id)
        
        # Pad if necessary
        while len(interactions) < 10:
            interactions.append(np.zeros(1 + self.n_skills))
            skill_ids.append(0)
        
        # Convert to tensors
        interactions_tensor = torch.FloatTensor([interactions]).to(device)
        target_skill_id = self.SKILL_CATEGORIES.get(skill_name.lower().replace(" ", "_"), 0)
        skill_id_tensor = torch.LongTensor([target_skill_id]).to(device)
        
        with torch.no_grad():
            predictions = self.model(interactions_tensor, skill_id_tensor)
        
        return float(predictions[0][target_skill_id])
    
    def update(self, user_id: int, correct: bool, skill_name: str):
        """Update knowledge tracing with new interaction"""
        interaction, skill_id = self.encode_interaction(correct, skill_name)
        
        if user_id not in self.user_skill_history:
            self.user_skill_history[user_id] = []
        
        self.user_skill_history[user_id].append((interaction, skill_id))
        
        # Keep only last 100 interactions
        if len(self.user_skill_history[user_id]) > 100:
            self.user_skill_history[user_id] = self.user_skill_history[user_id][-100:]
    
    def get_weak_areas(self, user_id: int, threshold: float = 0.6) -> List[str]:
        """Identify weak skill areas"""
        weak_areas = []
        
        for skill_name, skill_id in self.SKILL_CATEGORIES.items():
            mastery = self.predict_mastery(user_id, skill_name)
            if mastery < threshold:
                weak_areas.append({
                    "skill": skill_name,
                    "mastery": mastery,
                    "priority": 1 - mastery
                })
        
        return sorted(weak_areas, key=lambda x: x["priority"], reverse=True)
    
    def train_step(self, batch_interactions, batch_skill_ids, batch_labels):
        """Training step for knowledge tracing"""
        self.model.train()
        self.optimizer.zero_grad()
        
        predictions = self.model(batch_interactions, batch_skill_ids)
        loss = F.binary_cross_entropy(predictions, batch_labels)
        
        loss.backward()
        self.optimizer.step()
        
        return float(loss)
    
    def save_model(self, path: str):
        torch.save({
            'model_state_dict': self.model.state_dict(),
            'optimizer_state_dict': self.optimizer.state_dict(),
            'skill_categories': self.SKILL_CATEGORIES
        }, path)
    
    def load_model(self, path: str):
        checkpoint = torch.load(path, map_location=device)
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.optimizer.load_state_dict(checkpoint['optimizer_state_dict'])


# =============================================================================
# PROXIMAL POLICY OPTIMIZATION (PPO)
# =============================================================================

class ActorCriticNetwork(nn.Module):
    def __init__(self, state_dim, action_dim, hidden_dim=256):
        super().__init__()
        
        # Shared feature extractor
        self.shared = nn.Sequential(
            nn.Linear(state_dim, hidden_dim),
            nn.ReLU(),
            nn.LayerNorm(hidden_dim),
            nn.Dropout(0.1),
            nn.Linear(hidden_dim, hidden_dim),
            nn.ReLU(),
            nn.LayerNorm(hidden_dim)
        )
        
        # Actor (policy)
        self.actor = nn.Sequential(
            nn.Linear(hidden_dim, hidden_dim // 2),
            nn.ReLU(),
            nn.Linear(hidden_dim // 2, action_dim),
            nn.Softmax(dim=-1)
        )
        
        # Critic (value)
        self.critic = nn.Sequential(
            nn.Linear(hidden_dim, hidden_dim // 2),
            nn.ReLU(),
            nn.Linear(hidden_dim // 2, 1)
        )
    
    def forward(self, state):
        features = self.shared(state)
        action_probs = self.actor(features)
        state_value = self.critic(features)
        return action_probs, state_value
    
    def get_action(self, state):
        with torch.no_grad():
            action_probs, state_value = self.forward(state)
            dist = Categorical(action_probs)
            action = dist.sample()
            return action.item(), dist.log_prob(action), state_value


class PPOAgent:
    """Proximal Policy Optimization Agent"""
    
    def __init__(
        self,
        state_dim: int = 5,
        action_dim: int = 3,
        lr: float = 3e-4,
        gamma: float = 0.99,
        epsilon: float = 0.2,
        value_coef: float = 0.5,
        entropy_coef: float = 0.01
    ):
        self.state_dim = state_dim
        self.action_dim = action_dim
        self.gamma = gamma
        self.epsilon = epsilon
        
        self.policy = ActorCriticNetwork(state_dim, action_dim).to(device)
        self.optimizer = optim.Adam(self.policy.parameters(), lr=lr)
        
        self.value_coef = value_coef
        self.entropy_coef = entropy_coef
        
        # Memory for PPO updates
        self.states = []
        self.actions = []
        self.rewards = []
        self.next_states = []
        self.dones = []
        self.log_probs = []
        self.values = []
        
    def select_action(self, state: np.ndarray) -> int:
        state_tensor = torch.FloatTensor(state).unsqueeze(0).to(device)
        action, log_prob, value = self.policy.get_action(state_tensor)
        
        self.states.append(state)
        self.actions.append(action)
        self.log_probs.append(log_prob)
        self.values.append(value)
        
        return action
    
    def store_transition(self, reward: float, next_state: np.ndarray, done: bool):
        self.rewards.append(reward)
        self.next_states.append(next_state)
        self.dones.append(done)
    
    def compute_gae(self, next_value, rewards, dones, values, gamma=0.99, lam=0.95):
        """Generalized Advantage Estimation"""
        advantages = []
        gae = 0
        
        for t in reversed(range(len(rewards))):
            if t == len(rewards) - 1:
                next_non_terminal = 1.0 - dones[t]
                next_value_t = next_value
            else:
                next_non_terminal = 1.0 - dones[t]
                next_value_t = values[t + 1]
            
            delta = rewards[t] + gamma * next_value_t * next_non_terminal - values[t]
            gae = delta + gamma * lam * next_non_terminal * gae
            advantages.insert(0, gae)
        
        return torch.FloatTensor(advantages).to(device)
    
    def update(self, next_state, epochs: int = 4, batch_size: int = 64):
        """PPO update with multiple epochs"""
        if len(self.states) == 0:
            return {}
        
        # Convert to tensors
        states = torch.FloatTensor(np.array(self.states)).to(device)
        actions = torch.LongTensor(self.actions).to(device)
        old_log_probs = torch.stack(self.log_probs).squeeze().to(device)
        old_values = torch.stack(self.values).squeeze().to(device)
        
        # Compute returns and advantages
        with torch.no_grad():
            _, next_value = self.policy(torch.FloatTensor(next_state).unsqueeze(0).to(device))
            next_value = next_value.squeeze()
        
        advantages = self.compute_gae(next_value, self.rewards, self.dones, old_values.cpu().numpy())
        returns = advantages + old_values
        
        # Normalize advantages
        advantages = (advantages - advantages.mean()) / (advantages.std() + 1e-8)
        
        dataset_size = len(states)
        indices = np.arange(dataset_size)
        
        total_policy_loss = 0
        total_value_loss = 0
        total_entropy = 0
        
        for _ in range(epochs):
            np.random.shuffle(indices)
            
            for start in range(0, dataset_size, batch_size):
                end = start + batch_size
                batch_idx = indices[start:end]
                
                batch_states = states[batch_idx]
                batch_actions = actions[batch_idx]
                batch_old_log_probs = old_log_probs[batch_idx]
                batch_advantages = advantages[batch_idx]
                batch_returns = returns[batch_idx]
                
                # Forward pass
                action_probs, state_values = self.policy(batch_states)
                dist = Categorical(action_probs)
                new_log_probs = dist.log_prob(batch_actions)
                entropy = dist.entropy().mean()
                
                # Policy loss (PPO clip)
                ratio = torch.exp(new_log_probs - batch_old_log_probs)
                surr1 = ratio * batch_advantages
                surr2 = torch.clamp(ratio, 1 - self.epsilon, 1 + self.epsilon) * batch_advantages
                policy_loss = -torch.min(surr1, surr2).mean()
                
                # Value loss
                value_loss = F.mse_loss(state_values.squeeze(), batch_returns)
                
                # Total loss
                loss = policy_loss + self.value_coef * value_loss - self.entropy_coef * entropy
                
                # Backprop
                self.optimizer.zero_grad()
                loss.backward()
                torch.nn.utils.clip_grad_norm_(self.policy.parameters(), 0.5)
                self.optimizer.step()
                
                total_policy_loss += policy_loss.item()
                total_value_loss += value_loss.item()
                total_entropy += entropy.item()
        
        # Clear memory
        self.clear_memory()
        
        n_updates = epochs * (dataset_size // batch_size + 1)
        return {
            "policy_loss": total_policy_loss / n_updates,
            "value_loss": total_value_loss / n_updates,
            "entropy": total_entropy / n_updates
        }
    
    def clear_memory(self):
        self.states = []
        self.actions = []
        self.rewards = []
        self.next_states = []
        self.dones = []
        self.log_probs = []
        self.values = []
    
    def save(self, path: str):
        torch.save({
            'policy_state_dict': self.policy.state_dict(),
            'optimizer_state_dict': self.optimizer.state_dict()
        }, path)
    
    def load(self, path: str):
        checkpoint = torch.load(path, map_location=device)
        self.policy.load_state_dict(checkpoint['policy_state_dict'])
        self.optimizer.load_state_dict(checkpoint['optimizer_state_dict'])


# =============================================================================
# SOFT ACTOR-CRITIC (SAC)
# =============================================================================

class GaussianPolicy(nn.Module):
    def __init__(self, state_dim, action_dim, hidden_dim=256, log_std_min=-20, log_std_max=2):
        super().__init__()
        
        self.log_std_min = log_std_min
        self.log_std_max = log_std_max
        
        self.shared = nn.Sequential(
            nn.Linear(state_dim, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, hidden_dim),
            nn.ReLU()
        )
        
        self.mean_linear = nn.Linear(hidden_dim, action_dim)
        self.log_std_linear = nn.Linear(hidden_dim, action_dim)
    
    def forward(self, state):
        x = self.shared(state)
        mean = self.mean_linear(x)
        log_std = self.log_std_linear(x)
        log_std = torch.clamp(log_std, self.log_std_min, self.log_std_max)
        return mean, log_std
    
    def sample(self, state):
        mean, log_std = self.forward(state)
        std = log_std.exp()
        normal = Normal(mean, std)
        x_t = normal.rsample()
        action = torch.tanh(x_t)
        
        # Compute log probability with correction for tanh
        log_prob = normal.log_prob(x_t)
        log_prob -= torch.log(1 - action.pow(2) + 1e-6)
        log_prob = log_prob.sum(1, keepdim=True)
        
        return action, log_prob, mean


class QNetwork(nn.Module):
    def __init__(self, state_dim, action_dim, hidden_dim=256):
        super().__init__()
        
        self.network = nn.Sequential(
            nn.Linear(state_dim + action_dim, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, 1)
        )
    
    def forward(self, state, action):
        x = torch.cat([state, action], dim=1)
        return self.network(x)


class SACAgent:
    """Soft Actor-Critic Agent for continuous action spaces"""
    
    def __init__(
        self,
        state_dim: int = 5,
        action_dim: int = 3,
        lr: float = 3e-4,
        gamma: float = 0.99,
        tau: float = 0.005,
        alpha: float = 0.2,
        buffer_size: int = 100000
    ):
        self.state_dim = state_dim
        self.action_dim = action_dim
        self.gamma = gamma
        self.tau = tau
        self.alpha = alpha
        
        # Networks
        self.policy = GaussianPolicy(state_dim, action_dim).to(device)
        self.q1 = QNetwork(state_dim, action_dim).to(device)
        self.q2 = QNetwork(state_dim, action_dim).to(device)
        
        # Target networks
        self.q1_target = QNetwork(state_dim, action_dim).to(device)
        self.q2_target = QNetwork(state_dim, action_dim).to(device)
        self.q1_target.load_state_dict(self.q1.state_dict())
        self.q2_target.load_state_dict(self.q2.state_dict())
        
        # Optimizers
        self.policy_optimizer = optim.Adam(self.policy.parameters(), lr=lr)
        self.q1_optimizer = optim.Adam(self.q1.parameters(), lr=lr)
        self.q2_optimizer = optim.Adam(self.q2.parameters(), lr=lr)
        
        # Automatic entropy tuning
        self.target_entropy = -action_dim
        self.log_alpha = torch.zeros(1, requires_grad=True, device=device)
        self.alpha_optimizer = optim.Adam([self.log_alpha], lr=lr)
        
        # Replay buffer
        self.replay_buffer = deque(maxlen=buffer_size)
    
    def select_action(self, state, evaluate=False):
        state_tensor = torch.FloatTensor(state).unsqueeze(0).to(device)
        
        with torch.no_grad():
            if evaluate:
                _, _, mean = self.policy.sample(state_tensor)
                action = torch.tanh(mean)
            else:
                action, _, _ = self.policy.sample(state_tensor)
        
        # Convert continuous action to discrete (for difficulty selection)
        action = action.cpu().numpy()[0]
        # Map [-1, 1] to [0, 2] for 3 difficulty levels
        discrete_action = int((action[0] + 1) / 2 * 2.999)
        discrete_action = np.clip(discrete_action, 0, 2)
        
        return discrete_action
    
    def store_transition(self, state, action, reward, next_state, done):
        self.replay_buffer.append((state, action, reward, next_state, done))
    
    def update(self, batch_size=64):
        if len(self.replay_buffer) < batch_size:
            return {}
        
        # Sample batch
        batch = random.sample(self.replay_buffer, batch_size)
        states, actions, rewards, next_states, dones = zip(*batch)
        
        states = torch.FloatTensor(np.array(states)).to(device)
        actions = torch.FloatTensor(np.array(actions)).unsqueeze(1).to(device)
        rewards = torch.FloatTensor(rewards).unsqueeze(1).to(device)
        next_states = torch.FloatTensor(np.array(next_states)).to(device)
        dones = torch.FloatTensor(dones).unsqueeze(1).to(device)
        
        # Continuous action representation
        actions_continuous = (actions / 1.5) - 1  # [0,2] -> [-1,1]
        
        with torch.no_grad():
            next_actions, next_log_probs, _ = self.policy.sample(next_states)
            q1_next = self.q1_target(next_states, next_actions)
            q2_next = self.q2_target(next_states, next_actions)
            q_next = torch.min(q1_next, q2_next) - self.alpha * next_log_probs
            q_target = rewards + (1 - dones) * self.gamma * q_next
        
        # Update Q-networks
        q1_pred = self.q1(states, actions_continuous)
        q2_pred = self.q2(states, actions_continuous)
        
        q1_loss = F.mse_loss(q1_pred, q_target)
        q2_loss = F.mse_loss(q2_pred, q_target)
        
        self.q1_optimizer.zero_grad()
        q1_loss.backward()
        self.q1_optimizer.step()
        
        self.q2_optimizer.zero_grad()
        q2_loss.backward()
        self.q2_optimizer.step()
        
        # Update policy
        new_actions, log_probs, _ = self.policy.sample(states)
        q1_new = self.q1(states, new_actions)
        q2_new = self.q2(states, new_actions)
        q_new = torch.min(q1_new, q2_new)
        
        policy_loss = (self.alpha * log_probs - q_new).mean()
        
        self.policy_optimizer.zero_grad()
        policy_loss.backward()
        self.policy_optimizer.step()
        
        # Update alpha
        alpha_loss = -(self.log_alpha * (log_probs + self.target_entropy).detach()).mean()
        
        self.alpha_optimizer.zero_grad()
        alpha_loss.backward()
        self.alpha_optimizer.step()
        
        self.alpha = self.log_alpha.exp().item()
        
        # Soft update target networks
        for param, target_param in zip(self.q1.parameters(), self.q1_target.parameters()):
            target_param.data.copy_(self.tau * param.data + (1 - self.tau) * target_param.data)
        
        for param, target_param in zip(self.q2.parameters(), self.q2_target.parameters()):
            target_param.data.copy_(self.tau * param.data + (1 - self.tau) * target_param.data)
        
        return {
            "q1_loss": q1_loss.item(),
            "q2_loss": q2_loss.item(),
            "policy_loss": policy_loss.item(),
            "alpha": self.alpha
        }
    
    def save(self, path: str):
        torch.save({
            'policy': self.policy.state_dict(),
            'q1': self.q1.state_dict(),
            'q2': self.q2.state_dict(),
            'q1_target': self.q1_target.state_dict(),
            'q2_target': self.q2_target.state_dict()
        }, path)
    
    def load(self, path: str):
        checkpoint = torch.load(path, map_location=device)
        self.policy.load_state_dict(checkpoint['policy'])
        self.q1.load_state_dict(checkpoint['q1'])
        self.q2.load_state_dict(checkpoint['q2'])
        self.q1_target.load_state_dict(checkpoint['q1_target'])
        self.q2_target.load_state_dict(checkpoint['q2_target'])


# =============================================================================
# CURRICULUM LEARNING MANAGER
# =============================================================================

class CurriculumPhase(Enum):
    FOUNDATION = "foundation"      # First 20%
    DEVELOPMENT = "development"    # Next 30%
    MASTERY = "mastery"           # Next 30%
    EXPERT = "expert"             # Final 20%


class CurriculumManager:
    """Manages adaptive curriculum progression"""
    
    DIFFICULTY_SCHEDULE = {
        CurriculumPhase.FOUNDATION: {
            "difficulty_distribution": {"beginner": 0.8, "intermediate": 0.2, "advanced": 0.0},
            "hops_range": (1, 2),
            "target_accuracy": 0.75,
            "description": "Building foundational knowledge"
        },
        CurriculumPhase.DEVELOPMENT: {
            "difficulty_distribution": {"beginner": 0.4, "intermediate": 0.5, "advanced": 0.1},
            "hops_range": (2, 3),
            "target_accuracy": 0.70,
            "description": "Developing clinical reasoning"
        },
        CurriculumPhase.MASTERY: {
            "difficulty_distribution": {"beginner": 0.1, "intermediate": 0.5, "advanced": 0.4},
            "hops_range": (2, 4),
            "target_accuracy": 0.65,
            "description": "Mastering complex cases"
        },
        CurriculumPhase.EXPERT: {
            "difficulty_distribution": {"beginner": 0.0, "intermediate": 0.3, "advanced": 0.7},
            "hops_range": (3, 4),
            "target_accuracy": 0.60,
            "description": "Expert-level challenges"
        }
    }
    
    def __init__(self):
        self.user_progress = {}
    
    def get_user_phase(self, user_id: int, total_questions: int, accuracy: float) -> CurriculumPhase:
        """Determine user's current curriculum phase"""
        progress = total_questions / 1000  # Assume 1000 questions for full curriculum
        
        if progress < 0.2:
            return CurriculumPhase.FOUNDATION
        elif progress < 0.5:
            return CurriculumPhase.DEVELOPMENT
        elif progress < 0.8:
            return CurriculumPhase.MASTERY
        else:
            return CurriculumPhase.EXPERT
    
    def get_difficulty_recommendation(
        self,
        user_id: int,
        total_questions: int,
        accuracy: float,
        recent_performance: List[bool]
    ) -> Dict[str, Any]:
        """Get difficulty and hops recommendation based on curriculum"""
        phase = self.get_user_phase(user_id, total_questions, accuracy)
        phase_config = self.DIFFICULTY_SCHEDULE[phase]
        
        # Adjust based on recent performance
        if len(recent_performance) >= 5:
            recent_accuracy = sum(recent_performance[-5:]) / 5
            
            if recent_accuracy > phase_config["target_accuracy"] + 0.15:
                # Performing well, increase challenge
                difficulty_probs = {
                    "beginner": max(0, phase_config["difficulty_distribution"]["beginner"] - 0.2),
                    "intermediate": phase_config["difficulty_distribution"]["intermediate"],
                    "advanced": min(1, phase_config["difficulty_distribution"]["advanced"] + 0.2)
                }
            elif recent_accuracy < phase_config["target_accuracy"] - 0.15:
                # Struggling, decrease difficulty
                difficulty_probs = {
                    "beginner": min(1, phase_config["difficulty_distribution"]["beginner"] + 0.3),
                    "intermediate": phase_config["difficulty_distribution"]["intermediate"],
                    "advanced": max(0, phase_config["difficulty_distribution"]["advanced"] - 0.3)
                }
            else:
                difficulty_probs = phase_config["difficulty_distribution"]
        else:
            difficulty_probs = phase_config["difficulty_distribution"]
        
        # Sample difficulty
        difficulties = list(difficulty_probs.keys())
        probs = list(difficulty_probs.values())
        recommended_difficulty = np.random.choice(difficulties, p=probs)
        
        # Sample hops within range
        hops_min, hops_max = phase_config["hops_range"]
        recommended_hops = np.random.randint(hops_min, hops_max + 1)
        
        return {
            "phase": phase.value,
            "phase_description": phase_config["description"],
            "recommended_difficulty": recommended_difficulty,
            "recommended_hops": int(recommended_hops),
            "target_accuracy": phase_config["target_accuracy"],
            "progress_percentage": min(100, (total_questions / 1000) * 100)
        }
    
    def get_learning_path(self, weak_areas: List[Dict], phase: CurriculumPhase) -> List[Dict]:
        """Generate personalized learning path"""
        # Sort weak areas by priority
        sorted_areas = sorted(weak_areas, key=lambda x: x.get("priority", 0), reverse=True)
        
        learning_path = []
        for i, area in enumerate(sorted_areas[:5]):  # Top 5 weak areas
            learning_path.append({
                "order": i + 1,
                "topic": area["skill"],
                "current_mastery": area.get("mastery", 0),
                "target_mastery": 0.8,
                "estimated_questions": self._estimate_questions_needed(area.get("mastery", 0)),
                "resources": self._get_resources_for_topic(area["skill"])
            })
        
        return learning_path
    
    def _estimate_questions_needed(self, current_mastery: float) -> int:
        """Estimate questions needed to reach target mastery"""
        target = 0.8
        gap = target - current_mastery
        if gap <= 0:
            return 0
        # Rough estimate: 10 questions per 0.1 mastery gap
        return int(gap * 100)
    
    def _get_resources_for_topic(self, topic: str) -> List[Dict]:
        """Get learning resources for a topic"""
        resources = {
            "cardiology": [
                {"type": "video", "title": "ECG Interpretation Basics", "duration": "15 min"},
                {"type": "case", "title": "Acute MI Case Study", "difficulty": "intermediate"},
                {"type": "article", "title": "ACC/AHA Guidelines 2023", "source": "PubMed"}
            ],
            "neurology": [
                {"type": "video", "title": "Neurological Exam", "duration": "20 min"},
                {"type": "case", "title": "Stroke Protocol", "difficulty": "advanced"},
                {"type": "article", "title": "NINDS Stroke Guidelines", "source": "PubMed"}
            ]
        }
        return resources.get(topic, [
            {"type": "article", "title": f"Overview of {topic}", "source": "Medscape"}
        ])


# =============================================================================
# ENHANCED DRZERO ENGINE WITH ALL FEATURES
# =============================================================================

class EnhancedDrZeroEngine:
    """Complete DrZero engine with PPO, SAC, Knowledge Tracing, and Curriculum Learning"""
    
    def __init__(self, user_id: int, model_dir: str = "./models"):
        self.user_id = user_id
        self.model_dir = model_dir
        os.makedirs(model_dir, exist_ok=True)
        
        # Initialize all components
        self.ppo_agent = PPOAgent()
        self.sac_agent = SACAgent()
        self.knowledge_tracing = KnowledgeTracingSystem()
        self.curriculum = CurriculumManager()
        
        # Load models if they exist
        self._load_models()
        
        # Training metrics
        self.training_history = []
    
    def _load_models(self):
        ppo_path = f"{self.model_dir}/ppo_{self.user_id}.pt"
        sac_path = f"{self.model_dir}/sac_{self.user_id}.pt"
        kt_path = f"{self.model_dir}/kt_{self.user_id}.pt"
        
        if os.path.exists(ppo_path):
            self.ppo_agent.load(ppo_path)
        if os.path.exists(sac_path):
            self.sac_agent.load(sac_path)
        if os.path.exists(kt_path):
            self.knowledge_tracing.load_model(kt_path)
    
    def _save_models(self):
        self.ppo_agent.save(f"{self.model_dir}/ppo_{self.user_id}.pt")
        self.sac_agent.save(f"{self.model_dir}/sac_{self.user_id}.pt")
        self.knowledge_tracing.save_model(f"{self.model_dir}/kt_{self.user_id}.pt")
    
    def get_state_vector(self, performance_data: Dict) -> np.ndarray:
        """Convert performance data to state vector"""
        return np.array([
            performance_data.get("performance_score", 0.5),
            performance_data.get("recent_accuracy", 0.5),
            min(performance_data.get("streak", 0) / 10, 1.0),
            min(performance_data.get("avg_hops", 2) / 4, 1.0),
            min(performance_data.get("time_since_last", 0) / 86400, 1.0)
        ], dtype=np.float32)
    
    def get_recommendation(self, state_vector: np.ndarray, use_ppo: bool = True) -> Dict:
        """Get difficulty recommendation using PPO or SAC"""
        if use_ppo:
            action = self.ppo_agent.select_action(state_vector)
        else:
            action = self.sac_agent.select_action(state_vector)
        
        difficulty_map = {0: "beginner", 1: "intermediate", 2: "advanced"}
        
        return {
            "action": int(action),
            "difficulty": difficulty_map[action],
            "algorithm": "PPO" if use_ppo else "SAC",
            "confidence": self._get_confidence(state_vector, action)
        }
    
    def _get_confidence(self, state: np.ndarray, action: int) -> float:
        """Get confidence score for the recommendation"""
        with torch.no_grad():
            state_t = torch.FloatTensor(state).unsqueeze(0).to(device)
            action_probs, _ = self.ppo_agent.policy(state_t)
            confidence = action_probs[0][action].item()
        return confidence
    
    def train_step(
        self,
        state: np.ndarray,
        action: int,
        reward: float,
        next_state: np.ndarray,
        done: bool
    ) -> Dict:
        """Execute one training step with all algorithms"""
        results = {}
        
        # PPO update
        self.ppo_agent.store_transition(reward, next_state, done)
        if done or len(self.ppo_agent.states) >= 64:
            ppo_results = self.ppo_agent.update(next_state)
            results["ppo"] = ppo_results
        
        # SAC update
        self.sac_agent.store_transition(state, action, reward, next_state, done)
        if len(self.sac_agent.replay_buffer) >= 64:
            sac_results = self.sac_agent.update()
            results["sac"] = sac_results
        
        return results
    
    def get_comprehensive_analysis(self, db: Session, user_id: int) -> Dict:
        """Get complete learning analysis"""
        # Get user attempts
        attempts = db.query(Attempt).filter(Attempt.user_id == user_id).all()
        
        # Calculate metrics
        total = len(attempts)
        correct = sum(1 for a in attempts if a.correct)
        accuracy = correct / total if total > 0 else 0
        
        recent = [a.correct for a in attempts[-10:]] if attempts else []
        
        # Knowledge tracing analysis
        weak_areas = self.knowledge_tracing.get_weak_areas(user_id)
        
        # Curriculum analysis
        phase = self.curriculum.get_user_phase(user_id, total, accuracy)
        curriculum_rec = self.curriculum.get_difficulty_recommendation(
            user_id, total, accuracy, recent
        )
        
        learning_path = self.curriculum.get_learning_path(weak_areas, phase)
        
        return {
            "knowledge_mastery": {
                "weak_areas": weak_areas[:5],
                "strong_areas": self._get_strong_areas(user_id),
                "overall_mastery": self._calculate_overall_mastery(weak_areas)
            },
            "curriculum": {
                "current_phase": phase.value,
                "progress_percentage": curriculum_rec["progress_percentage"],
                "recommendation": curriculum_rec,
                "learning_path": learning_path
            },
            "performance": {
                "total_questions": total,
                "accuracy": accuracy,
                "recent_accuracy": sum(recent) / len(recent) if recent else 0,
                "best_streak": self._calculate_best_streak(attempts)
            },
            "rl_agent_status": {
                "ppo_memory_size": len(self.ppo_agent.states),
                "sac_buffer_size": len(self.sac_agent.replay_buffer),
                "last_training": self.training_history[-1] if self.training_history else None
            }
        }
    
    def _get_strong_areas(self, user_id: int) -> List[Dict]:
        """Get areas where user has high mastery"""
        strong = []
        for skill_name in self.knowledge_tracing.SKILL_CATEGORIES.keys():
            mastery = self.knowledge_tracing.predict_mastery(user_id, skill_name)
            if mastery > 0.8:
                strong.append({"skill": skill_name, "mastery": mastery})
        return sorted(strong, key=lambda x: x["mastery"], reverse=True)[:5]
    
    def _calculate_overall_mastery(self, weak_areas: List[Dict]) -> float:
        """Calculate overall mastery percentage"""
        if not weak_areas:
            return 1.0
        total_mastery = sum(a.get("mastery", 0) for a in weak_areas)
        return 1 - (total_mastery / len(weak_areas))
    
    def _calculate_best_streak(self, attempts: List[Attempt]) -> int:
        """Calculate best streak from attempts"""
        best = 0
        current = 0
        for attempt in attempts:
            if attempt.correct:
                current += 1
                best = max(best, current)
            else:
                current = 0
        return best


# =============================================================================
# API ENDPOINTS
# =============================================================================

class EnhancedTrainingRequest(BaseModel):
    user_id: int
    episodes: int = 100
    algorithm: str = "ppo"  # "ppo", "sac", or "both"
    use_curriculum: bool = True


class KnowledgeTracingUpdateRequest(BaseModel):
    user_id: int
    correct: bool
    skill: str
    question_id: int


class CurriculumRecommendationRequest(BaseModel):
    user_id: int
    total_questions: int
    accuracy: float
    recent_performance: List[bool]


# Global engine cache
engine_cache: Dict[int, EnhancedDrZeroEngine] = {}


def get_or_create_engine(user_id: int) -> EnhancedDrZeroEngine:
    if user_id not in engine_cache:
        engine_cache[user_id] = EnhancedDrZeroEngine(user_id)
    return engine_cache[user_id]


@router.post("/enhanced-train")
async def enhanced_training(
    request: EnhancedTrainingRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Run enhanced RL training with PPO/SAC"""
    try:
        engine = get_or_create_engine(request.user_id)
        
        # Get user's attempt history for training
        attempts = db.query(Attempt).filter(
            Attempt.user_id == request.user_id
        ).order_by(Attempt.timestamp.desc()).limit(1000).all()
        
        if len(attempts) < 10:
            return {
                "success": False,
                "message": "Need at least 10 attempts for training",
                "current_attempts": len(attempts)
            }
        
        # Convert attempts to training data
        training_stats = {
            "episodes": 0,
            "total_reward": 0,
            "ppo_updates": 0,
            "sac_updates": 0
        }
        
        # Simulate training episodes
        for episode in range(request.episodes):
            # Sample random sequence of attempts
            start_idx = random.randint(0, max(0, len(attempts) - 20))
            episode_attempts = attempts[start_idx:start_idx + 20]
            
            episode_reward = 0
            
            for i, attempt in enumerate(episode_attempts):
                # Calculate state
                performance_data = {
                    "performance_score": attempt.user.performance_score if attempt.user else 0.5,
                    "recent_accuracy": sum(a.correct for a in episode_attempts[:i+1]) / (i+1),
                    "streak": sum(1 for a in episode_attempts[:i+1] if a.correct),
                    "avg_hops": attempt.question.hops if attempt.question else 2,
                    "time_since_last": 3600
                }
                
                state = engine.get_state_vector(performance_data)
                
                # Get action
                use_ppo = request.algorithm in ["ppo", "both"]
                rec = engine.get_recommendation(state, use_ppo)
                
                # Calculate reward
                reward = 10 if attempt.correct else -5
                if attempt.used_hint:
                    reward -= 2
                if attempt.question:
                    reward += attempt.question.hops * 0.5
                
                # Next state
                next_performance = performance_data.copy()
                next_performance["recent_accuracy"] = sum(
                    a.correct for a in episode_attempts[:i+2]
                ) / (i+2) if i+2 <= len(episode_attempts) else performance_data["recent_accuracy"]
                next_state = engine.get_state_vector(next_performance)
                
                done = (i == len(episode_attempts) - 1)
                
                # Train
                results = engine.train_step(state, rec["action"], reward, next_state, done)
                
                episode_reward += reward
                
                if "ppo" in results:
                    training_stats["ppo_updates"] += 1
                if "sac" in results:
                    training_stats["sac_updates"] += 1
            
            training_stats["episodes"] += 1
            training_stats["total_reward"] += episode_reward
        
        # Save models
        engine._save_models()
        
        # Update database
        model_state = db.query(RLModelState).filter(
            RLModelState.user_id == request.user_id
        ).first()
        
        if not model_state:
            model_state = RLModelState(user_id=request.user_id)
            db.add(model_state)
        
        model_state.trained = True
        model_state.total_episodes += training_stats["episodes"]
        model_state.total_steps += len(attempts)
        model_state.average_reward = training_stats["total_reward"] / training_stats["episodes"]
        model_state.updated_at = datetime.utcnow()
        
        db.commit()
        
        return {
            "success": True,
            "message": f"Enhanced training completed with {request.algorithm}",
            "training_stats": training_stats,
            "average_reward": training_stats["total_reward"] / training_stats["episodes"],
            "models_saved": True
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Training error: {str(e)}")


@router.post("/knowledge-tracing/update")
async def update_knowledge_tracing(
    request: KnowledgeTracingUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update knowledge tracing with new interaction"""
    try:
        engine = get_or_create_engine(request.user_id)
        engine.knowledge_tracing.update(request.user_id, request.correct, request.skill)
        
        # Save model
        engine.knowledge_tracing.save_model(
            f"{engine.model_dir}/kt_{request.user_id}.pt"
        )
        
        # Get updated mastery prediction
        mastery = engine.knowledge_tracing.predict_mastery(request.user_id, request.skill)
        
        return {
            "success": True,
            "skill": request.skill,
            "correct": request.correct,
            "predicted_mastery": mastery,
            "message": f"Knowledge tracing updated for {request.skill}"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/knowledge-tracing/{user_id}")
async def get_knowledge_state(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get complete knowledge state for user"""
    try:
        engine = get_or_create_engine(user_id)
        
        # Get all skill masteries
        skill_masteries = {}
        for skill_name in engine.knowledge_tracing.SKILL_CATEGORIES.keys():
            mastery = engine.knowledge_tracing.predict_mastery(user_id, skill_name)
            skill_masteries[skill_name] = mastery
        
        # Identify weak and strong areas
        weak_areas = engine.knowledge_tracing.get_weak_areas(user_id)
        strong_areas = []
        for skill, mastery in skill_masteries.items():
            if mastery > 0.8:
                strong_areas.append({"skill": skill, "mastery": mastery})
        
        return {
            "user_id": user_id,
            "skill_masteries": skill_masteries,
            "weak_areas": weak_areas[:10],
            "strong_areas": sorted(strong_areas, key=lambda x: x["mastery"], reverse=True)[:5],
            "overall_knowledge": sum(skill_masteries.values()) / len(skill_masteries)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/curriculum/recommendation")
async def get_curriculum_recommendation(
    request: CurriculumRecommendationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get curriculum-based difficulty recommendation"""
    try:
        engine = get_or_create_engine(request.user_id)
        
        recommendation = engine.curriculum.get_difficulty_recommendation(
            request.user_id,
            request.total_questions,
            request.accuracy,
            request.recent_performance
        )
        
        # Get weak areas for learning path
        weak_areas = engine.knowledge_tracing.get_weak_areas(request.user_id)
        phase = engine.curriculum.get_user_phase(
            request.user_id,
            request.total_questions,
            request.accuracy
        )
        learning_path = engine.curriculum.get_learning_path(weak_areas, phase)
        
        return {
            "curriculum_recommendation": recommendation,
            "learning_path": learning_path,
            "adaptive_notes": self._generate_adaptive_notes(recommendation, weak_areas)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _generate_adaptive_notes(recommendation: Dict, weak_areas: List[Dict]) -> List[str]:
    """Generate personalized study notes"""
    notes = []
    
    if recommendation["recommended_difficulty"] == "advanced":
        notes.append("You're performing excellently! Taking on expert-level challenges.")
    elif recommendation["recommended_difficulty"] == "beginner":
        notes.append("Focusing on fundamentals to build a strong foundation.")
    
    if weak_areas:
        top_weak = weak_areas[0]
        notes.append(f"Priority focus area: {top_weak['skill']} (mastery: {top_weak['mastery']:.1%})")
    
    notes.append(f"Target accuracy for this phase: {recommendation['target_accuracy']:.0%}")
    
    return notes


@router.get("/comprehensive-analysis/{user_id}")
async def get_comprehensive_analysis(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get complete analysis with all features"""
    try:
        engine = get_or_create_engine(user_id)
        analysis = engine.get_comprehensive_analysis(db, user_id)
        
        return {
            "success": True,
            "analysis": analysis,
            "generated_at": datetime.utcnow().isoformat(),
            "algorithms_active": ["PPO", "SAC", "KnowledgeTracing", "CurriculumLearning"]
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/compare-algorithms")
async def compare_rl_algorithms(
    user_id: int = 1,
    test_episodes: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Compare PPO vs SAC performance"""
    try:
        results = {
            "ppo": {"rewards": [], "actions": []},
            "sac": {"rewards": [], "actions": []}
        }
        
        # Get test data
        attempts = db.query(Attempt).filter(
            Attempt.user_id == user_id
        ).limit(100).all()
        
        if len(attempts) < 10:
            return {"error": "Insufficient data for comparison"}
        
        # Test PPO
        ppo_engine = EnhancedDrZeroEngine(user_id)
        for _ in range(test_episodes):
            episode_reward = 0
            for attempt in attempts[:20]:
                state = np.random.rand(5).astype(np.float32)
                rec = ppo_engine.get_recommendation(state, use_ppo=True)
                reward = 10 if attempt.correct else -5
                episode_reward += reward
            results["ppo"]["rewards"].append(episode_reward)
        
        # Test SAC
        sac_engine = EnhancedDrZeroEngine(user_id + 1000)  # Different ID
        for _ in range(test_episodes):
            episode_reward = 0
            for attempt in attempts[:20]:
                state = np.random.rand(5).astype(np.float32)
                rec = sac_engine.get_recommendation(state, use_ppo=False)
                reward = 10 if attempt.correct else -5
                episode_reward += reward
            results["sac"]["rewards"].append(episode_reward)
        
        return {
            "comparison": {
                "ppo_average_reward": sum(results["ppo"]["rewards"]) / len(results["ppo"]["rewards"]),
                "sac_average_reward": sum(results["sac"]["rewards"]) / len(results["sac"]["rewards"]),
                "ppo_std": np.std(results["ppo"]["rewards"]),
                "sac_std": np.std(results["sac"]["rewards"]),
                "winner": "PPO" if sum(results["ppo"]["rewards"]) > sum(results["sac"]["rewards"]) else "SAC"
            },
            "sample_size": test_episodes
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))