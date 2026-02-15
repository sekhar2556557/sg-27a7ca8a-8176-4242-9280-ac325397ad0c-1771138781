from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    """Application configuration"""
    # App settings
    APP_NAME: str = "MedAI Tutor"
    DEBUG: bool = False
    
    # Security
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Database
    DATABASE_URL: str = "sqlite:///./medai_tutor.db"
    
    # Kimi K2 API (Moonshot AI)
    KIMI_API_KEY: str = ""
    KIMI_API_BASE: str = "https://api.moonshot.cn/v1"
    KIMI_MODEL: str = "kimi-k2-latest"
    
    # PubMed API (NCBI E-utilities)
    PUBMED_API_KEY: str = ""
    PUBMED_EMAIL: str = "your-email@example.com"
    PUBMED_TOOL: str = "MedAITutor"
    
    # RL Training
    RL_LEARNING_RATE: float = 0.001
    RL_GAMMA: float = 0.99
    RL_EPSILON: float = 0.1
    RL_BATCH_SIZE: int = 32
    
    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()

settings = get_settings()