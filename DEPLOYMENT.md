# MedAI Tutor - Deployment Guide

## 🚀 Quick Start

### Option 1: Local Development

```bash
# 1. Clone and setup
git clone <repository>
cd medai-tutor
./setup.sh

# 2. Add your Kimi K2 API key
# Edit backend/.env and add:
# KIMI_API_KEY=your_actual_key_here

# 3. Start services
./start.sh
```

### Option 2: Docker (Recommended)

```bash
# 1. Add your API keys
cp .env.example .env
# Edit .env with your keys

# 2. Build and run
docker-compose up --build

# 3. Access application
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

## 🔑 Getting Kimi K2 API Key

1. Visit: https://platform.moonshot.cn/
2. Create an account
3. Generate an API key
4. Add to `backend/.env`:
   ```
   KIMI_API_KEY=sk-your-actual-key
   ```

## 🐳 Docker Deployment

### Production Docker Compose

```yaml
version: '3.8'

services:
  backend:
    build: ./backend
    environment:
      - DATABASE_URL=postgresql://user:pass@db:5432/medai
      - SECRET_KEY=${SECRET_KEY}
      - KIMI_API_KEY=${KIMI_API_KEY}
    depends_on:
      - db

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    environment:
      - NEXT_PUBLIC_API_URL=/api

  db:
    image: postgres:15
    environment:
      - POSTGRES_DB=medai
      - POSTGRES_USER=user
      - POSTGRES_PASSWORD=pass
    volumes:
      - postgres_data:/var/lib/postgresql/data

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
```

## ☁️ Cloud Deployment

### Vercel (Frontend)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Railway/Render (Backend)

1. Connect GitHub repository
2. Set environment variables
3. Deploy automatically

### AWS Deployment

```bash
# Using ECS
aws ecs create-cluster --cluster-name medai-tutor

# Or Elastic Beanstalk
eb init -p python-3.11 medai-tutor
eb create production
```

## 🔒 Security Checklist

- [ ] Change default SECRET_KEY
- [ ] Use HTTPS in production
- [ ] Enable CORS properly
- [ ] Set up rate limiting
- [ ] Use PostgreSQL instead of SQLite
- [ ] Enable JWT token rotation
- [ ] Set up monitoring
- [ ] Configure logging

## 📊 Monitoring

### Health Checks

```bash
# Backend health
curl http://localhost:8000/health

# Full system check
curl http://localhost:8000/api/health
```

### Logs

```bash
# Docker logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Local logs
tail -f backend/logs/app.log
```

## 🔄 CI/CD Pipeline

### GitHub Actions

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to Production
        run: |
          docker-compose -f docker-compose.prod.yml up -d
```

## 📈 Scaling

### Horizontal Scaling

```yaml
# docker-compose.scale.yml
services:
  backend:
    deploy:
      replicas: 3
```

### Database Scaling

- Use PostgreSQL with connection pooling
- Implement read replicas
- Add Redis for caching

## 🆘 Troubleshooting

### Common Issues

**Backend won't start:**
```bash
# Check Python version
python3 --version  # Should be 3.11+

# Check dependencies
pip list | grep fastapi

# View logs
tail -f backend/logs/app.log
```

**Frontend build errors:**
```bash
# Clear cache
rm -rf node_modules .next
npm install
npm run build
```

**Database errors:**
```bash
# Reset database
rm backend/medai_tutor.db
# Restart backend to recreate
```

## 📝 Environment Variables

### Required

| Variable | Description | Example |
|----------|-------------|---------|
| KIMI_API_KEY | Moonshot AI API key | sk-abc123 |
| SECRET_KEY | JWT signing key | random-string |

### Optional

| Variable | Default | Description |
|----------|---------|-------------|
| DATABASE_URL | sqlite:///./medai_tutor.db | Database connection |
| ACCESS_TOKEN_EXPIRE_MINUTES | 30 | JWT access token lifetime |
| RL_LEARNING_RATE | 0.001 | RL model learning rate |
| RL_GAMMA | 0.99 | RL discount factor |

## 🎯 Production Checklist

Before deploying to production:

- [ ] Use strong SECRET_KEY
- [ ] Configure production database (PostgreSQL)
- [ ] Set up SSL/TLS certificates
- [ ] Enable rate limiting
- [ ] Configure CORS for your domain
- [ ] Set up monitoring and alerting
- [ ] Configure log aggregation
- [ ] Test disaster recovery
- [ ] Document API for users
- [ ] Set up automated backups