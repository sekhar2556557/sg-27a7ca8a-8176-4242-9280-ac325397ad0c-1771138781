from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn
from routers import auth, tutor, cases, quiz, training, pubmed, rl_training
from database import engine, Base
from config import settings

# Create database tables
Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    print("🚀 Starting MedAI Tutor Backend...")
    yield
    print("👋 Shutting down MedAI Tutor Backend...")

app = FastAPI(
    title="MedAI Tutor API",
    description="AI-powered medical education platform with DrZero RL engine",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://your-frontend.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(tutor.router, prefix="/api/tutor", tags=["AI Tutor"])
app.include_router(cases.router, prefix="/api/cases", tags=["Clinical Cases"])
app.include_router(quiz.router, prefix="/api/quiz", tags=["Quiz System"])
app.include_router(training.router, prefix="/api/training", tags=["DrZero Training"])
app.include_router(pubmed.router, prefix="/api/pubmed", tags=["PubMed Integration"])
app.include_router(rl_training.router, prefix="/api/rl", tags=["RL Training"])

@app.get("/")
async def root():
    return {
        "message": "MedAI Tutor API",
        "version": "1.0.0",
        "features": [
            "Kimi K2 LLM Integration",
            "DrZero RL Engine",
            "PubMed Medical Search",
            "JWT Authentication"
        ]
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "medai-tutor-api"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)