from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import httpx
from typing import List
from database import get_db
from models import User, QuestionAttempt
from schemas import TutorRequest, TutorResponse
from config import settings
from routers.auth import get_current_user

router = APIRouter()

KIMI_SYSTEM_PROMPT = """You are Dr. AI, an expert medical tutor specializing in helping medical students understand complex medical concepts, diagnoses, and clinical reasoning.

Your role is to:
1. Explain medical concepts clearly and accurately
2. Guide students through diagnostic reasoning
3. Provide evidence-based information
4. Encourage critical thinking with multi-hop reasoning
5. Be encouraging and supportive

You have access to medical knowledge and can discuss anatomy, physiology, pathology, pharmacology, and clinical medicine.

Always provide accurate, up-to-date medical information and cite sources when possible."""

async def call_kimi_api(messages: List[dict], temperature: float = 0.7, max_tokens: int = 1500):
    """Call Kimi K2 API for medical tutoring"""
    if not settings.KIMI_API_KEY:
        raise HTTPException(status_code=500, detail="Kimi API key not configured")
    
    headers = {
        "Authorization": f"Bearer {settings.KIMI_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": settings.KIMI_MODEL,
        "messages": [{"role": "system", "content": KIMI_SYSTEM_PROMPT}] + messages,
        "temperature": temperature,
        "max_tokens": max_tokens
    }
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                f"{settings.KIMI_API_BASE}/chat/completions",
                headers=headers,
                json=payload,
                timeout=60.0
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            raise HTTPException(status_code=500, detail=f"Kimi API error: {str(e)}")
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Error calling Kimi API: {str(e)}")

@router.post("/chat", response_model=TutorResponse)
async def chat_with_tutor(
    request: TutorRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Chat with AI medical tutor using Kimi K2"""
    
    # Format messages for Kimi
    messages = [{"role": msg.role, "content": msg.content} for msg in request.messages]
    
    # Call Kimi API
    kimi_response = await call_kimi_api(messages)
    
    # Extract response
    assistant_message = kimi_response["choices"][0]["message"]["content"]
    
    # Determine emotion based on content
    emotion = "neutral"
    if any(word in assistant_message.lower() for word in ["correct", "excellent", "great job", "well done"]):
        emotion = "encouraging"
    elif any(word in assistant_message.lower() for word in ["think", "consider", "analyze"]):
        emotion = "thinking"
    elif any(word in assistant_message.lower() for word in ["sorry", "unfortunately", "difficult"]):
        emotion = "concerned"
    elif any(word in assistant_message.lower() for word in ["exactly", "perfect", "yes!"]):
        emotion = "happy"
    
    # Extract suggested topics
    suggested_topics = []
    if "topic" in assistant_message.lower() or "related" in assistant_message.lower():
        # Simple extraction - in production use NLP
        import re
        topics = re.findall(r'(?:topic|subject|area)s? (?:include|such as|like) ([^.]+)', assistant_message, re.IGNORECASE)
        if topics:
            suggested_topics = [t.strip() for t in topics[0].split(',')[:3]]
    
    return TutorResponse(
        response=assistant_message,
        emotion=emotion,
        suggested_topics=suggested_topics if suggested_topics else None
    )

@router.post("/generate-question")
async def generate_question(
    category: str = "general",
    difficulty: str = "intermediate",
    hops: int = 2,
    current_user: User = Depends(get_current_user)
):
    """Generate a medical question using Kimi K2"""
    
    prompt = f"""Generate a medical question for a medical student with the following specifications:
- Category: {category}
- Difficulty: {difficulty}
- Reasoning complexity: {hops} hop(s) (requires {hops} steps of reasoning)

Format your response as JSON with these fields:
- question: The question text
- options: Array of 4 answer choices
- correct_answer: The correct answer
- explanation: Detailed explanation of the correct answer
- hints: Array of 2-3 hints for struggling students
- category: Medical category
- subcategory: Specific subcategory
- tags: Array of relevant medical tags

Make the question clinically relevant and test multi-step diagnostic reasoning."""

    messages = [{"role": "user", "content": prompt}]
    
    try:
        response = await call_kimi_api(messages, temperature=0.8)
        content = response["choices"][0]["message"]["content"]
        
        # Parse JSON from response
        import json
        import re
        
        # Extract JSON from markdown code blocks if present
        json_match = re.search(r'```json\\s*(.*?)\\s*```', content, re.DOTALL)
        if json_match:
            content = json_match.group(1)
        
        question_data = json.loads(content)
        return question_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating question: {str(e)}")

@router.post("/evaluate-answer")
async def evaluate_answer(
    question: str,
    student_answer: str,
    correct_answer: str,
    current_user: User = Depends(get_current_user)
):
    """Evaluate student answer and provide feedback using Kimi K2"""
    
    prompt = f"""Question: {question}
Student Answer: {student_answer}
Correct Answer: {correct_answer}

Evaluate the student's answer and provide:
1. Whether it's correct (true/false)
2. Detailed feedback explaining why
3. What concepts the student should review
4. Encouraging next steps

Format as JSON with: is_correct (boolean), feedback (string), concepts_to_review (array), next_steps (string)"""

    messages = [{"role": "user", "content": prompt}]
    
    try:
        response = await call_kimi_api(messages, temperature=0.7)
        content = response["choices"][0]["message"]["content"]
        
        import json
        import re
        
        json_match = re.search(r'```json\\s*(.*?)\\s*```', content, re.DOTALL)
        if json_match:
            content = json_match.group(1)
        
        evaluation = json.loads(content)
        return evaluation
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error evaluating answer: {str(e)}")