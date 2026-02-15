#!/usr/bin/env python3
"""
MedAI Tutor Backend Runner
Run this to start the FastAPI server with all integrations
"""

import uvicorn
import os
from pathlib import Path

def check_environment():
    """Check and validate environment configuration"""
    required_vars = [
        "KIMI_API_KEY",
        "SECRET_KEY"
    ]
    
    missing = []
    for var in required_vars:
        if not os.getenv(var):
            missing.append(var)
    
    if missing:
        print("⚠️  Missing required environment variables:")
        for var in missing:
            print(f"  - {var}")
        print("\nPlease create a .env file with these variables:")
        print("  KIMI_API_KEY=your_kimi_api_key")
        print("  SECRET_KEY=your_secret_key")
        print("\nContinuing with demo mode (some features may be limited)...")
        return False
    return True

def main():
    """Run the FastAPI server"""
    print("=" * 60)
    print("🏥 MedAI Tutor Backend Server")
    print("=" * 60)
    
    # Check environment
    ready = check_environment()
    
    if ready:
        print("\n✅ Environment configured correctly")
    else:
        print("\n⚠️  Running in demo mode")
    
    print("\n🚀 Starting FastAPI server...")
    print("   API Documentation: http://localhost:8000/docs")
    print("   API Base URL: http://localhost:8000")
    print("   Frontend should connect to this URL")
    print("\nPress Ctrl+C to stop\n")
    
    # Run server
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )

if __name__ == "__main__":
    main()