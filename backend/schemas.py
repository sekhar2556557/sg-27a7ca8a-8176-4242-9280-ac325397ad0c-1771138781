from pydantic import BaseModel, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime
from models import DifficultyLevel, UserRole

# User schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    current_difficulty: Optional[DifficultyLevel] = None

class UserResponse(UserBase):
    id: int
    role: UserRole
    is_active: bool
    current_difficulty: DifficultyLevel
    total_questions_attempted: int
    total_correct: int
    current_streak: int
    longest_streak: int
    average_hops: float
    evolution_level: int
    performance_score: float
    created_at: datetime
    
    class Config:
        from_attributes = True

# Token schemas
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenPayload(BaseModel):
    sub: Optional[int] = None
    exp: Optional[datetime] = None

# Question schemas
class QuestionBase(BaseModel):
    question_text: str
    correct_answer: str
    options: Optional[List[str]] = None
    explanation: Optional[str] = None
    hints: Optional[List[str]] = None
    difficulty: DifficultyLevel = DifficultyLevel.BEGINNER
    hops: int = 1
    category: str
    subcategory: Optional[str] = None
    tags: Optional[List[str]] = None

class QuestionCreate(QuestionBase):
    pass

class QuestionResponse(QuestionBase):
    id: int
    q_value: float
    success_rate: float
    times_asked: int
    times_correct: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# Attempt schemas
class AttemptCreate(BaseModel):
    question_id: int
    user_answer: str
    time_taken_seconds: Optional[int] = None
    hints_used: int = 0

class AttemptResponse(BaseModel):
    id: int
    user_id: int
    question_id: int
    user_answer: str
    is_correct: bool
    correct_answer: str
    explanation: Optional[str] = None
    time_taken_seconds: Optional[int] = None
    hints_used: int
    reward: float
    created_at: datetime
    
    class Config:
        from_attributes = True

# Tutor schemas
class TutorMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class TutorRequest(BaseModel):
    messages: List[TutorMessage]
    user_id: Optional[int] = None

class TutorResponse(BaseModel):
    response: str
    emotion: Optional[str] = "neutral"
    suggested_topics: Optional[List[str]] = None

# PubMed schemas
class PubMedSearchRequest(BaseModel):
    query: str
    max_results: int = 10
    use_cache: bool = True

class PubMedArticle(BaseModel):
    pmid: str
    title: str
    abstract: Optional[str] = None
    authors: List[str] = []
    journal: Optional[str] = None
    publication_date: Optional[str] = None
    url: str

class PubMedSearchResponse(BaseModel):
    query: str
    total_count: int
    articles: List[PubMedArticle]
    search_date: datetime

# RL Training schemas
class RLState(BaseModel):
    user_id: int
    current_difficulty: DifficultyLevel
    performance_score: float
    recent_accuracy: float
    streak: int
    avg_hops: float

class RLAction(BaseModel):
    action_type: str  # "increase_difficulty", "decrease_difficulty", "same"
    new_difficulty: DifficultyLevel
    question_id: int

class RLTrainingRequest(BaseModel):
    user_id: int
    episode_length: int = 100
    learning_rate: Optional[float] = None

class RLTrainingResponse(BaseModel):
    success: bool
    episodes_completed: int
    average_reward: float
    best_reward: float
    policy_improvement: float

# Case schemas
class ClinicalCase(BaseModel):
    id: str
    title: str
    category: str
    difficulty: DifficultyLevel
    hops: int
    estimated_time: str
    patient_info: Dict[str, Any]
    history: str
    symptoms: List[str]
    vitals: Dict[str, Any]
    diagnostic_findings: Optional[Dict[str, Any]] = None
    questions: List[Dict[str, Any]]