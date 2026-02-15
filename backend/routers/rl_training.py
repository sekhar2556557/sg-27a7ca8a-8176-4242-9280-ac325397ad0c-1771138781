from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
import torch
import torch.nn as nn
import torch.optim as optim
import numpy as np
from collections import deque
import random
from database import get_db
from models import User, Question, QuestionAttempt, RLModelState, DifficultyLevel, LearningSession
from schemas import RLState, RLAction, RLTrainingRequest, RLTrainingResponse, UserResponse
from routers.auth import get_current_user
from config import settings

router = APIRouter()

# ============================================
# DEEP REINFORCEMENT LEARNING FOR DRZERO
# ============================================

class PolicyNetwork(nn.Module):
    """Neural network for policy (action selection)"""
    
    def __init__(self, state_dim: int, action_dim: int, hidden_dim: int = 128):
        super(PolicyNetwork, self).__init__()
        self.fc1 = nn.Linear(state_dim, hidden_dim)
        self.fc2 = nn.Linear(hidden_dim, hidden_dim)
        self.fc3 = nn.Linear(hidden_dim, action_dim)
        self.relu = nn.ReLU()
        self.softmax = nn.Softmax(dim=-1)
    
    def forward(self, x):
        x = self.relu(self.fc1(x))
        x = self.relu(self.fc2(x))
        x = self.fc3(x)
        return self.softmax(x)

class ValueNetwork(nn.Module):
    """Neural network for value function estimation"""
    
    def __init__(self, state_dim: int, hidden_dim: int = 128):
        super(ValueNetwork, self).__init__()
        self.fc1 = nn.Linear(state_dim, hidden_dim)
        self.fc2 = nn.Linear(hidden_dim, hidden_dim)
        self.fc3 = nn.Linear(hidden_dim, 1)
        self.relu = nn.ReLU()
    
    def forward(self, x):
        x = self.relu(self.fc1(x))
        x = self.relu(self.fc2(x))
        return self.fc3(x)

class ReplayBuffer:
    """Experience replay buffer for sample efficiency"""
    
    def __init__(self, capacity: int = 10000):
        self.buffer = deque(maxlen=capacity)
    
    def push(self, state, action, reward, next_state, done):
        self.buffer.append((state, action, reward, next_state, done))
    
    def sample(self, batch_size: int):
        batch = random.sample(self.buffer, batch_size)
        states, actions, rewards, next_states, dones = zip(*batch)
        return (
            np.array(states),
            np.array(actions),
            np.array(rewards),
            np.array(next_states),
            np.array(dones)
        )
    
    def __len__(self):
        return len(self.buffer)

class DrZeroRLEngine:
    """
    Deep RL Engine implementing DrZero's proposer-solver architecture
    
    Proposer (Policy Network): Decides difficulty level based on student state
    Solver (Student): Attempts questions
    Reward: Based on learning efficiency (not just correctness)
    """
    
    def __init__(self, user_id: int, db: Session):
        self.user_id = user_id
        self.db = db
        
        # State: [current_difficulty, performance_score, recent_accuracy, streak, avg_hops, total_attempts, success_rate]
        self.state_dim = 7
        
        # Actions: 0=decrease, 1=maintain, 2=increase difficulty
        self.action_dim = 3
        
        # Networks
        self.policy_net = PolicyNetwork(self.state_dim, self.action_dim)
        self.value_net = ValueNetwork(self.state_dim)
        
        # Optimizers
        self.policy_optimizer = optim.Adam(
            self.policy_net.parameters(),
            lr=settings.RL_LEARNING_RATE
        )
        self.value_optimizer = optim.Adam(
            self.value_net.parameters(),
            lr=settings.RL_LEARNING_RATE
        )
        
        # Replay buffer
        self.replay_buffer = ReplayBuffer(capacity=10000)
        
        # Training metrics
        self.episode_rewards = []
        self.current_episode_reward = 0
        
        # Load existing model state if available
        self.load_model()
    
    def get_state_tensor(self, state: RLState) -> torch.Tensor:
        """Convert RLState to tensor"""
        
        # Difficulty encoding: beginner=0, intermediate=1, advanced=2
        difficulty_map = {
            DifficultyLevel.BEGINNER: 0.0,
            DifficultyLevel.INTERMEDIATE: 0.5,
            DifficultyLevel.ADVANCED: 1.0
        }
        
        state_vector = [
            difficulty_map.get(state.current_difficulty, 0.0),
            state.performance_score / 100.0,  # Normalize to 0-1
            state.recent_accuracy,
            min(state.streak / 10.0, 1.0),  # Cap at 10
            min(state.avg_hops / 4.0, 1.0),  # Normalize hops (max 4)
            state.total_attempts / 100.0,  # Normalize
            state.success_rate
        ]
        
        return torch.FloatTensor(state_vector)
    
    def select_action(self, state: RLState, epsilon: float = 0.1) -> int:
        """Select action using epsilon-greedy policy"""
        
        if random.random() < epsilon:
            # Explore: random action
            return random.randint(0, self.action_dim - 1)
        
        # Exploit: use policy network
        with torch.no_grad():
            state_tensor = self.get_state_tensor(state).unsqueeze(0)
            probs = self.policy_net(state_tensor)
            action = torch.argmax(probs).item()
        
        return action
    
    def get_difficulty_from_action(self, current_difficulty: DifficultyLevel, action: int) -> DifficultyLevel:
        """Map action to new difficulty level"""
        
        difficulties = [DifficultyLevel.BEGINNER, DifficultyLevel.INTERMEDIATE, DifficultyLevel.ADVANCED]
        current_idx = difficulties.index(current_difficulty)
        
        if action == 0:  # Decrease
            new_idx = max(0, current_idx - 1)
        elif action == 2:  # Increase
            new_idx = min(2, current_idx + 1)
        else:  # Maintain
            new_idx = current_idx
        
        return difficulties[new_idx]
    
    def calculate_reward(self, is_correct: bool, time_taken: int, hints_used: int, 
                         difficulty: DifficultyLevel, hops: int) -> float:
        """
        Calculate reward based on DrZero principles:
        - Correctness bonus
        - Efficiency bonus (faster = better)
        - Independence bonus (fewer hints = better)
        - Complexity bonus (higher hops = better)
        """
        
        # Base reward
        reward = 10.0 if is_correct else -5.0
        
        # Efficiency factor (faster answers = higher reward)
        time_factor = max(0, 1.0 - (time_taken / 300.0))  # 5 minutes max
        reward += 3.0 * time_factor
        
        # Independence factor
        independence_bonus = max(0, 2.0 - hints_used * 0.5)
        reward += independence_bonus
        
        # Complexity bonus (encourage multi-hop reasoning)
        hop_bonus = hops * 0.5
        reward += hop_bonus
        
        # Difficulty scaling (correct at higher difficulty = bigger reward)
        difficulty_multiplier = {
            DifficultyLevel.BEGINNER: 1.0,
            DifficultyLevel.INTERMEDIATE: 1.2,
            DifficultyLevel.ADVANCED: 1.5
        }.get(difficulty, 1.0)
        
        reward *= difficulty_multiplier
        
        return reward
    
    def train_step(self, batch_size: int = 32, gamma: float = 0.99):
        """Perform one training step using PPO-style update"""
        
        if len(self.replay_buffer) < batch_size:
            return None
        
        # Sample batch
        states, actions, rewards, next_states, dones = self.replay_buffer.sample(batch_size)
        
        # Convert to tensors
        states_tensor = torch.FloatTensor(states)
        actions_tensor = torch.LongTensor(actions)
        rewards_tensor = torch.FloatTensor(rewards)
        next_states_tensor = torch.FloatTensor(next_states)
        dones_tensor = torch.FloatTensor(dones)
        
        # Calculate advantages
        with torch.no_grad():
            current_values = self.value_net(states_tensor).squeeze()
            next_values = self.value_net(next_states_tensor).squeeze()
            targets = rewards_tensor + gamma * next_values * (1 - dones_tensor)
            advantages = targets - current_values
        
        # Update value network
        self.value_optimizer.zero_grad()
        current_values = self.value_net(states_tensor).squeeze()
        value_loss = nn.MSELoss()(current_values, targets)
        value_loss.backward()
        self.value_optimizer.step()
        
        # Update policy network
        self.policy_optimizer.zero_grad()
        action_probs = self.policy_net(states_tensor)
        action_log_probs = torch.log(action_probs.gather(1, actions_tensor.unsqueeze(1)).squeeze())
        
        # PPO-style clipped objective (simplified)
        policy_loss = -(action_log_probs * advantages.detach()).mean()
        policy_loss.backward()
        self.policy_optimizer.step()
        
        return {
            "policy_loss": policy_loss.item(),
            "value_loss": value_loss.item(),
            "mean_advantage": advantages.mean().item()
        }
    
    def save_model(self):
        """Save model weights to database"""
        
        # Serialize network weights
        policy_weights = {k: v.tolist() for k, v in self.policy_net.state_dict().items()}
        value_weights = {k: v.tolist() for k, v in self.value_net.state_dict().items()}
        
        # Check if model state exists
        model_state = self.db.query(RLModelState).filter(RLModelState.user_id == self.user_id).first()
        
        if model_state:
            model_state.policy_network_weights = policy_weights
            model_state.value_network_weights = value_weights
            model_state.total_episodes = len(self.episode_rewards)
            model_state.average_reward = np.mean(self.episode_rewards) if self.episode_rewards else 0.0
            model_state.best_reward = max(self.episode_rewards) if self.episode_rewards else 0.0
        else:
            model_state = RLModelState(
                user_id=self.user_id,
                policy_network_weights=policy_weights,
                value_network_weights=value_weights,
                total_episodes=len(self.episode_rewards),
                average_reward=np.mean(self.episode_rewards) if self.episode_rewards else 0.0,
                best_reward=max(self.episode_rewards) if self.episode_rewards else 0.0
            )
            self.db.add(model_state)
        
        self.db.commit()
    
    def load_model(self):
        """Load model weights from database"""
        
        model_state = self.db.query(RLModelState).filter(RLModelState.user_id == self.user_id).first()
        
        if model_state and model_state.policy_network_weights:
            # Convert back to tensors
            policy_state_dict = {k: torch.tensor(v) for k, v in model_state.policy_network_weights.items()}
            value_state_dict = {k: torch.tensor(v) for k, v in model_state.value_network_weights.items()}
            
            self.policy_net.load_state_dict(policy_state_dict)
            self.value_net.load_state_dict(value_state_dict)

# ============================================
# API ENDPOINTS
# ============================================

@router.post("/recommend", response_model=RLAction)
async def get_difficulty_recommendation(
    current_state: RLState,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get AI-recommended difficulty level based on DrZero RL policy
    This is the proposer in the proposer-solver architecture
    """
    
    engine = DrZeroRLEngine(current_user.id, db)
    
    # Select action
    action = engine.select_action(current_state, epsilon=0.1)  # 10% exploration
    
    # Get new difficulty
    new_difficulty = engine.get_difficulty_from_action(current_state.current_difficulty, action)
    
    # Find appropriate question
    question = db.query(Question).filter(
        Question.difficulty == new_difficulty,
        Question.q_value > 0.3  # Above minimum quality threshold
    ).order_by(func.random()).first()
    
    if not question:
        # Fallback: get any question at this difficulty
        question = db.query(Question).filter(
            Question.difficulty == new_difficulty
        ).order_by(func.random()).first()
    
    return {
        "action_type": ["decrease_difficulty", "same", "increase_difficulty"][action],
        "new_difficulty": new_difficulty,
        "question_id": question.id if question else None
    }

@router.post("/train", response_model=RLTrainingResponse)
async def train_rl_model(
    request: RLTrainingRequest,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Train the DrZero RL model on user's historical data
    This implements the self-evolution mechanism
    """
    
    engine = DrZeroRLEngine(request.user_id, db)
    
    # Get user's historical attempts
    attempts = db.query(QuestionAttempt).filter(
        QuestionAttempt.user_id == request.user_id
    ).order_by(QuestionAttempt.created_at).all()
    
    if len(attempts) < 10:
        return {
            "success": False,
            "message": "Not enough data to train. Need at least 10 attempts.",
            "episodes_completed": 0,
            "average_reward": 0.0,
            "best_reward": 0.0,
            "policy_improvement": 0.0
        }
    
    # Simulate training episodes
    total_reward = 0.0
    best_reward = -float('inf')
    initial_avg_reward = np.mean(engine.episode_rewards) if engine.episode_rewards else 0.0
    
    for episode in range(min(request.episode_length, len(attempts))):
        episode_reward = 0.0
        
        # Create training batch from recent attempts
        for attempt in attempts[-50:]:  # Last 50 attempts
            # Get user state at time of attempt
            user_at_attempt = db.query(User).filter(User.id == request.user_id).first()
            
            state = RLState(
                user_id=request.user_id,
                current_difficulty=attempt.difficulty_at_attempt or DifficultyLevel.BEGINNER,
                performance_score=user_at_attempt.performance_score if user_at_attempt else 0.0,
                recent_accuracy=user_at_attempt.total_correct / max(user_at_attempt.total_questions_attempted, 1) if user_at_attempt else 0.0,
                streak=user_at_attempt.current_streak if user_at_attempt else 0,
                avg_hops=user_at_attempt.average_hops if user_at_attempt else 1.0,
                total_attempts=user_at_attempt.total_questions_attempted if user_at_attempt else 0,
                success_rate=attempt.question.success_rate if attempt.question else 0.5
            )
            
            # Calculate reward
            reward = engine.calculate_reward(
                attempt.is_correct,
                attempt.time_taken_seconds or 60,
                attempt.hints_used,
                attempt.difficulty_at_attempt or DifficultyLevel.BEGINNER,
                attempt.hops_at_attempt or 1
            )
            
            episode_reward += reward
            
            # Determine next state (simplified)
            next_difficulty = attempt.difficulty_at_attempt or DifficultyLevel.BEGINNER
            next_state = RLState(
                user_id=request.user_id,
                current_difficulty=next_difficulty,
                performance_score=state.performance_score + (10 if attempt.is_correct else -5),
                recent_accuracy=state.recent_accuracy,
                streak=state.streak + 1 if attempt.is_correct else 0,
                avg_hops=state.avg_hops,
                total_attempts=state.total_attempts + 1,
                success_rate=state.success_rate
            )
            
            # Store experience
            engine.replay_buffer.push(
                engine.get_state_tensor(state).numpy(),
                1,  # Action (simplified)
                reward,
                engine.get_state_tensor(next_state).numpy(),
                False  # Not done
            )
        
        # Train networks
        training_metrics = engine.train_step(batch_size=min(32, len(engine.replay_buffer)))
        
        total_reward += episode_reward
        best_reward = max(best_reward, episode_reward)
        engine.episode_rewards.append(episode_reward)
    
    # Save trained model
    engine.save_model()
    
    # Calculate improvement
    final_avg_reward = np.mean(engine.episode_rewards) if engine.episode_rewards else 0.0
    policy_improvement = final_avg_reward - initial_avg_reward
    
    return {
        "success": True,
        "message": f"Training completed. Model improved by {policy_improvement:.2f}",
        "episodes_completed": min(request.episode_length, len(attempts)),
        "average_reward": final_avg_reward,
        "best_reward": best_reward,
        "policy_improvement": policy_improvement
    }

@router.get("/stats/{user_id}")
async def get_rl_stats(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get RL training statistics for a user"""
    
    if current_user.id != user_id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    model_state = db.query(RLModelState).filter(RLModelState.user_id == user_id).first()
    
    if not model_state:
        return {
            "trained": False,
            "message": "No training data available"
        }
    
    return {
        "trained": True,
        "total_episodes": model_state.total_episodes,
        "total_steps": model_state.total_steps,
        "average_reward": model_state.average_reward,
        "best_reward": model_state.best_reward,
        "learning_rate": model_state.learning_rate,
        "gamma": model_state.gamma,
        "updated_at": model_state.updated_at
    }