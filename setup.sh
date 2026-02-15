#!/bin/bash

# MedAI Tutor - Setup Script
# Run this to set up the complete environment

set -e

echo "=========================================="
echo "🏥 MedAI Tutor - Setup"
echo "=========================================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Check Python
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python 3 is not installed${NC}"
    echo "Please install Python 3.11 or higher"
    exit 1
fi

PYTHON_VERSION=$(python3 --version | cut -d' ' -f2 | cut -d'.' -f1,2)
echo -e "${GREEN}✅ Python version: $PYTHON_VERSION${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Please install Node.js 18 or higher"
    exit 1
fi

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
echo -e "${GREEN}✅ Node.js version: $(node --version)${NC}"

# Setup Backend
echo ""
echo -e "${YELLOW}📦 Setting up Backend...${NC}"
cd backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install dependencies
echo "Installing Python dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# Create .env if it doesn't exist
if [ ! -f ".env" ]; then
    echo "Creating .env file..."
    cat > .env << EOL
# MedAI Tutor Backend Configuration
# Get your API key from: https://platform.moonshot.cn/

# Required
KIMI_API_KEY=your_kimi_api_key_here
SECRET_KEY=$(openssl rand -hex 32)

# Database
DATABASE_URL=sqlite:///./medai_tutor.db

# JWT Settings
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_MINUTES=10080

# RL Training
RL_LEARNING_RATE=0.001
RL_GAMMA=0.99
RL_EPSILON=0.1
RL_BATCH_SIZE=32
EOL
    echo -e "${YELLOW}⚠️  Please edit backend/.env with your actual Kimi K2 API key${NC}"
fi

cd ..

# Setup Frontend
echo ""
echo -e "${YELLOW}📦 Setting up Frontend...${NC}"
npm install

# Create frontend .env if it doesn't exist
if [ ! -f ".env.local" ]; then
    echo "Creating .env.local file..."
    cat > .env.local << EOL
# MedAI Tutor Frontend Configuration
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
EOL
fi

echo ""
echo "=========================================="
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Edit backend/.env and add your Kimi K2 API key"
echo "   Get one at: https://platform.moonshot.cn/"
echo ""
echo "2. Start the application:"
echo "   ./start.sh"
echo ""
echo "3. Or use Docker:"
echo "   docker-compose up --build"
echo ""