#!/bin/bash

# MedAI Tutor - Complete Startup Script
# This script starts both backend and frontend

set -e

echo "=========================================="
echo "🏥 MedAI Tutor - Starting Services"
echo "=========================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env file exists
if [ ! -f "backend/.env" ]; then
    echo -e "${YELLOW}⚠️  backend/.env not found. Creating from example...${NC}"
    if [ -f ".env.example" ]; then
        cp .env.example backend/.env
        echo -e "${YELLOW}⚠️  Please edit backend/.env with your actual API keys${NC}"
    fi
fi

# Function to check if a port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0
    else
        return 1
    fi
}

# Check ports
if check_port 8000; then
    echo -e "${RED}❌ Port 8000 is already in use${NC}"
    exit 1
fi

if check_port 3000; then
    echo -e "${RED}❌ Port 3000 is already in use${NC}"
    exit 1
fi

# Start Backend
echo -e "${GREEN}🚀 Starting FastAPI Backend...${NC}"
cd backend
pip install -q -r requirements.txt 2>/dev/null || echo "Dependencies already installed"
python run.py &
BACKEND_PID=$!
cd ..

# Wait for backend to be ready
echo "⏳ Waiting for backend to start..."
for i in {1..30}; do
    if curl -s http://localhost:8000/health > /dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend is ready!${NC}"
        break
    fi
    sleep 1
    echo -n "."
done

# Start Frontend
echo -e "${GREEN}🚀 Starting Next.js Frontend...${NC}"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "=========================================="
echo -e "${GREEN}✅ MedAI Tutor is running!${NC}"
echo "=========================================="
echo ""
echo "🌐 Frontend: http://localhost:3000"
echo "🔧 Backend:  http://localhost:8000"
echo "📚 API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Wait for interrupt
trap "echo -e '${RED}🛑 Stopping services...${NC}'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT
wait