"""
Voice Conversation Router
Real-time voice chat with AI tutor using WebSocket
"""

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
import base64
import io
import httpx
import os
from database import get_db
from routers.auth import get_current_user
from models import User
import json

router = APIRouter(prefix="/api/voice", tags=["voice"])

KIMI_API_KEY = os.getenv("KIMI_API_KEY")
KIMI_API_URL = "https://api.moonshot.cn/v1/chat/completions"

# TTS Configuration
TTS_PROVIDER = os.getenv("TTS_PROVIDER", "kimi")  # kimi, azure, elevenlabs


class VoiceConversationManager:
    """Manages WebSocket voice conversations"""
    
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.conversation_history: Dict[str, list] = {}
    
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.conversation_history[user_id] = []
    
    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        if user_id in self.conversation_history:
            del self.conversation_history[user_id]
    
    async def process_audio(self, user_id: str, audio_data: bytes) -> Dict[str, Any]:
        """Process audio input and generate response"""
        try:
            # 1. Speech-to-Text (Simulated - integrate with actual STT service)
            # In production, use Whisper API, Azure Speech, etc.
            transcribed_text = await self.speech_to_text(audio_data)
            
            # 2. Add to conversation history
            self.conversation_history[user_id].append({
                "role": "user",
                "content": transcribed_text
            })
            
            # 3. Get AI response from Kimi
            ai_response = await self.get_ai_response(
                self.conversation_history[user_id]
            )
            
            # 4. Add AI response to history
            self.conversation_history[user_id].append({
                "role": "assistant",
                "content": ai_response
            })
            
            # 5. Text-to-Speech
            audio_response = await self.text_to_speech(ai_response)
            
            return {
                "transcribed_text": transcribed_text,
                "ai_response": ai_response,
                "audio_response": base64.b64encode(audio_response).decode('utf-8'),
                "emotion": self.detect_emotion(ai_response)
            }
            
        except Exception as e:
            return {
                "error": str(e),
                "transcribed_text": "",
                "ai_response": "I apologize, I couldn't process that. Could you please try again?",
                "audio_response": "",
                "emotion": "concerned"
            }
    
    async def speech_to_text(self, audio_data: bytes) -> str:
        """Convert speech to text using external API"""
        # Placeholder - integrate with Whisper, Azure, etc.
        # For now, return a simulated response
        return "What are the symptoms of myocardial infarction?"
    
    async def get_ai_response(self, conversation_history: list) -> str:
        """Get AI response from Kimi"""
        headers = {
            "Authorization": f"Bearer {KIMI_API_KEY}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": "moonshot-v1-128k",
            "messages": [
                {
                    "role": "system",
                    "content": """You are a medical education AI tutor. 
                    Provide clear, accurate medical information.
                    Be encouraging and supportive.
                    Use appropriate medical terminology but explain complex concepts.
                    Keep responses concise (2-3 sentences) for voice conversation."""
                }
            ] + conversation_history[-5:],  # Last 5 messages for context
            "temperature": 0.7,
            "max_tokens": 300
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                KIMI_API_URL,
                json=payload,
                headers=headers,
                timeout=30.0
            )
            
            result = response.json()
            return result["choices"][0]["message"]["content"]
    
    async def text_to_speech(self, text: str) -> bytes:
        """Convert text to speech"""
        # Placeholder - integrate with TTS service
        # For now, return empty bytes (frontend will use browser TTS)
        return b""
    
    def detect_emotion(self, text: str) -> str:
        """Detect emotion from AI response"""
        text_lower = text.lower()
        if any(word in text_lower for word in ["excellent", "great", "wonderful", "perfect"]):
            return "happy"
        elif any(word in text_lower for word in ["think", "consider", "perhaps"]):
            return "thinking"
        elif any(word in text_lower for word in ["don't worry", "you'll get it", "keep trying"]):
            return "encouraging"
        elif any(word in text_lower for word in ["incorrect", "wrong", "not quite"]):
            return "concerned"
        return "neutral"


manager = VoiceConversationManager()


@router.websocket("/chat/{user_id}")
async def voice_chat_websocket(websocket: WebSocket, user_id: str):
    """
    WebSocket endpoint for real-time voice conversation
    """
    await manager.connect(websocket, user_id)
    
    try:
        while True:
            # Receive audio data from client
            data = await websocket.receive_json()
            
            if data.get("type") == "audio":
                audio_base64 = data.get("audio", "")
                audio_bytes = base64.b64decode(audio_base64)
                
                # Process and respond
                response = await manager.process_audio(user_id, audio_bytes)
                
                await websocket.send_json({
                    "type": "response",
                    **response
                })
            
            elif data.get("type") == "text":
                # Handle text input as well
                user_message = data.get("message", "")
                
                manager.conversation_history[user_id].append({
                    "role": "user",
                    "content": user_message
                })
                
                ai_response = await manager.get_ai_response(
                    manager.conversation_history[user_id]
                )
                
                manager.conversation_history[user_id].append({
                    "role": "assistant",
                    "content": ai_response
                })
                
                audio_response = await manager.text_to_speech(ai_response)
                
                await websocket.send_json({
                    "type": "response",
                    "transcribed_text": user_message,
                    "ai_response": ai_response,
                    "audio_response": base64.b64encode(audio_response).decode('utf-8') if audio_response else "",
                    "emotion": manager.detect_emotion(ai_response)
                })
            
            elif data.get("type") == "ping":
                await websocket.send_json({"type": "pong"})
                
    except WebSocketDisconnect:
        manager.disconnect(user_id)
    except Exception as e:
        await websocket.send_json({
            "type": "error",
            "message": str(e)
        })
        manager.disconnect(user_id)


@router.post("/tts")
async def text_to_speech_endpoint(
    text: str,
    voice: str = "alloy",
    speed: float = 1.0
):
    """
    Convert text to speech
    """
    try:
        # Integrate with TTS provider
        # Options: OpenAI TTS, Azure, ElevenLabs, etc.
        
        # For now, return instructions for frontend TTS
        return {
            "use_browser_tts": True,
            "text": text,
            "voice": voice,
            "speed": speed,
            "fallback_url": None
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS error: {str(e)}")


@router.post("/stt")
async def speech_to_text_endpoint(
    audio: bytes,
    language: str = "en"
):
    """
    Convert speech to text
    """
    try:
        # Integrate with STT provider
        # Options: Whisper API, Azure Speech, etc.
        
        return {
            "text": "Transcribed text would appear here",
            "confidence": 0.95,
            "language": language
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"STT error: {str(e)}")


@router.get("/supported-voices")
async def get_supported_voices():
    """
    Get list of available voices for TTS
    """
    return {
        "voices": [
            {"id": "alloy", "name": "Alloy", "gender": "neutral", "locale": "en-US"},
            {"id": "echo", "name": "Echo", "gender": "male", "locale": "en-US"},
            {"id": "fable", "name": "Fable", "gender": "female", "locale": "en-US"},
            {"id": "onyx", "name": "Onyx", "gender": "male", "locale": "en-US"},
            {"id": "nova", "name": "Nova", "gender": "female", "locale": "en-US"},
            {"id": "shimmer", "name": "Shimmer", "gender": "female", "locale": "en-US"}
        ]
    }