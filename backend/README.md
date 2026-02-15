# MedAI Tutor Backend

FastAPI backend for the AI-powered medical education platform with DrZero RL engine.

## Features

- **JWT Authentication**: Secure user authentication
- **Kimi K2 Integration**: LLM-powered medical tutoring
- **PubMed Search**: Real medical literature search
- **RL Training**: Actual reinforcement learning for adaptive difficulty
- **DrZero Engine**: Proposer-solver architecture implementation

## Setup

1. **Install Dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

2. **Environment Variables**
   ```bash
   cp ../.env.example .env
   # Edit .env with your API keys
   ```

3. **Run Server**
   ```bash
   python main.py
   # Or with reload:
   uvicorn main:app --reload --port 8000
   ```

4. **API Documentation**
   - Swagger UI: http://localhost:8000/docs
   - ReDoc: http://localhost:8000/redoc

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh access token

### AI Tutor
- `POST /api/tutor/chat` - Chat with AI tutor
- `POST /api/tutor/generate-question` - Generate medical question
- `POST /api/tutor/evaluate-answer` - Evaluate student answer

### PubMed
- `POST /api/pubmed/search` - Search medical literature
- `POST /api/pubmed/article/{pmid}` - Get article abstract

### RL Training
- `POST /api/rl/recommend` - Get difficulty recommendation
- `POST /api/rl/train` - Train RL model
- `GET /api/rl/stats/{user_id}` - Get training statistics

## RL Training

The DrZero RL engine uses:
- **Policy Network**: Neural network for action selection
- **Value Network**: Estimates state values
- **PPO-style updates**: Proximal policy optimization
- **Experience Replay**: Efficient sample usage

Training rewards are based on:
- Correctness (+10/-5)
- Speed efficiency (+3 max)
- Independence from hints (+2 max)
- Reasoning complexity (+0.5 per hop)
- Difficulty scaling (1.0-1.5x multiplier)