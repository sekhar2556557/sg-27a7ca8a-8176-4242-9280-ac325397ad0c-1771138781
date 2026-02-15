from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey, JSON, Enum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum

class DifficultyLevel(str, enum.Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"

class UserRole(str, enum.Enum):
    STUDENT = "student"
    ADMIN = "admin"

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String)
    role = Column(Enum(UserRole), default=UserRole.STUDENT)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Learning profile
    current_difficulty = Column(Enum(DifficultyLevel), default=DifficultyLevel.BEGINNER)
    total_questions_attempted = Column(Integer, default=0)
    total_correct = Column(Integer, default=0)
    current_streak = Column(Integer, default=0)
    longest_streak = Column(Integer, default=0)
    average_hops = Column(Float, default=1.0)
    evolution_level = Column(Integer, default=1)
    performance_score = Column(Float, default=0.0)
    
    # Relationships
    attempts = relationship("QuestionAttempt", back_populates="user")
    sessions = relationship("LearningSession", back_populates="user")

class Question(Base):
    __tablename__ = "questions"
    
    id = Column(Integer, primary_key=True, index=True)
    question_text = Column(Text, nullable=False)
    correct_answer = Column(Text, nullable=False)
    options = Column(JSON)  # For multiple choice
    explanation = Column(Text)
    hints = Column(JSON, default=list)
    
    # Metadata
    difficulty = Column(Enum(DifficultyLevel), default=DifficultyLevel.BEGINNER)
    hops = Column(Integer, default=1)
    category = Column(String, index=True)
    subcategory = Column(String)
    tags = Column(JSON, default=list)
    
    # DrZero RL
    q_value = Column(Float, default=0.0)
    success_rate = Column(Float, default=0.5)
    times_asked = Column(Integer, default=0)
    times_correct = Column(Integer, default=0)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    attempts = relationship("QuestionAttempt", back_populates="question")

class QuestionAttempt(Base):
    __tablename__ = "question_attempts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    
    # Attempt data
    user_answer = Column(Text)
    is_correct = Column(Boolean)
    time_taken_seconds = Column(Integer)
    hints_used = Column(Integer, default=0)
    
    # DrZero metrics
    difficulty_at_attempt = Column(Enum(DifficultyLevel))
    hops_at_attempt = Column(Integer)
    reward = Column(Float, default=0.0)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    user = relationship("User", back_populates="attempts")
    question = relationship("Question", back_populates="attempts")

class LearningSession(Base):
    __tablename__ = "learning_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Session metrics
    start_time = Column(DateTime(timezone=True), server_default=func.now())
    end_time = Column(DateTime(timezone=True))
    questions_asked = Column(Integer, default=0)
    correct_answers = Column(Integer, default=0)
    avg_hops = Column(Float, default=0.0)
    session_score = Column(Float, default=0.0)
    
    # RL state
    initial_difficulty = Column(Enum(DifficultyLevel))
    final_difficulty = Column(Enum(DifficultyLevel))
    
    # Relationships
    user = relationship("User", back_populates="sessions")

class RLModelState(Base):
    __tablename__ = "rl_model_states"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Neural network weights (serialized)
    policy_network_weights = Column(JSON)
    value_network_weights = Column(JSON)
    
    # Training metrics
    total_episodes = Column(Integer, default=0)
    total_steps = Column(Integer, default=0)
    average_reward = Column(Float, default=0.0)
    best_reward = Column(Float, default=0.0)
    
    # Hyperparameters
    learning_rate = Column(Float, default=0.001)
    gamma = Column(Float, default=0.99)
    
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class PubMedCache(Base):
    __tablename__ = "pubmed_cache"
    
    id = Column(Integer, primary_key=True, index=True)
    query = Column(String, index=True, nullable=False)
    results = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True))