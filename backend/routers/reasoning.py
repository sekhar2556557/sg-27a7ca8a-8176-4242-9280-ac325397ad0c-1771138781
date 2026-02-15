"""
Advanced Reasoning Chains Router
Implements Chain-of-Thought, Socratic questioning, and diagnostic reasoning
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
import httpx
import os
from database import get_db
from routers.auth import get_current_user
from models import User

router = APIRouter(prefix="/api/reasoning", tags=["reasoning"])

KIMI_API_KEY = os.getenv("KIMI_API_KEY")
KIMI_API_URL = "https://api.moonshot.cn/v1/chat/completions"


class ReasoningStep(BaseModel):
    step_number: int
    title: str
    content: str
    reasoning: str
    evidence: Optional[List[str]] = None
    confidence: float


class ChainOfThoughtRequest(BaseModel):
    clinical_case: str
    reasoning_type: str = "diagnostic"  # diagnostic, treatment, pathophysiology
    detail_level: str = "comprehensive"  # brief, standard, comprehensive


class ChainOfThoughtResponse(BaseModel):
    case_summary: str
    reasoning_chain: List[ReasoningStep]
    final_conclusion: str
    differential_diagnoses: List[Dict[str, Any]]
    confidence_level: float
    teaching_points: List[str]
    socratic_questions: List[str]


class SocraticDialogRequest(BaseModel):
    topic: str
    student_response: Optional[str] = None
    conversation_history: List[Dict[str, str]] = []
    depth_level: int = 1  # 1-5


class SocraticDialogResponse(BaseModel):
    question: str
    hints: List[str]
    expected_concepts: List[str]
    next_steps: List[str]
    is_complete: bool


class DiagnosticPathwayRequest(BaseModel):
    presentation: str
    current_step: str = "history"  # history, physical, labs, imaging, diagnosis
    findings_so_far: Dict[str, Any] = {}


class DiagnosticPathwayResponse(BaseModel):
    current_step: str
    completed_steps: List[str]
    next_options: List[Dict[str, Any]]
    reasoning: str
    key_considerations: List[str]


REASONING_PROMPTS = {
    "diagnostic": """You are an expert diagnostician teaching medical students.
    Use systematic diagnostic reasoning:
    1. Identify chief complaint and key history
    2. Generate differential diagnoses
    3. Identify key features distinguishing each diagnosis
    4. Plan diagnostic workup
    5. Interpret findings
    6. Arrive at most likely diagnosis
    
    Show your reasoning process explicitly at each step.""",
    
    "treatment": """You are a clinician determining optimal treatment.
    Consider:
    1. Evidence-based guidelines
    2. Patient-specific factors (age, comorbidities)
    3. Risk-benefit analysis
    4. First-line vs alternative therapies
    5. Monitoring parameters
    6. When to escalate/change treatment""",
    
    "pathophysiology": """You are explaining disease mechanisms.
    Structure your explanation:
    1. Normal physiology baseline
    2. Initial insult/pathway disruption
    3. Cascade of downstream effects
    4. Clinical manifestations correlation
    5. Therapeutic intervention points"""
}


@router.post("/chain-of-thought", response_model=ChainOfThoughtResponse)
async def generate_reasoning_chain(
    request: ChainOfThoughtRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Generate step-by-step diagnostic reasoning for a clinical case
    """
    try:
        system_prompt = REASONING_PROMPTS.get(
            request.reasoning_type, 
            REASONING_PROMPTS["diagnostic"]
        )
        
        detail_instruction = {
            "brief": "Provide a concise 3-4 step reasoning process",
            "standard": "Provide a thorough 5-7 step reasoning process",
            "comprehensive": "Provide a detailed 8-10 step reasoning process with extensive explanations"
        }.get(request.detail_level, "Provide a thorough reasoning process")
        
        payload = {
            "model": "moonshot-v1-128k",
            "messages": [
                {
                    "role": "system",
                    "content": f"{system_prompt}\n\n{detail_instruction}"
                },
                {
                    "role": "user",
                    "content": f"""Analyze this clinical case using step-by-step reasoning:

{request.clinical_case}

Provide your response in this exact JSON format:
{{
    "case_summary": "Brief summary of the case",
    "reasoning_chain": [
        {{
            "step_number": 1,
            "title": "Step title",
            "content": "Detailed content",
            "reasoning": "Why this step matters",
            "evidence": ["supporting point 1", "point 2"],
            "confidence": 0.85
        }}
    ],
    "final_conclusion": "Primary diagnosis or recommendation",
    "differential_diagnoses": [
        {{"diagnosis": "Name", "probability": 0.7, "supporting_features": [], "against_features": []}}
    ],
    "confidence_level": 0.8,
    "teaching_points": ["point 1", "point 2"],
    "socratic_questions": ["question 1", "question 2"]
}}"""
                }
            ],
            "temperature": 0.3,
            "max_tokens": 4000
        }
        
        headers = {
            "Authorization": f"Bearer {KIMI_API_KEY}",
            "Content-Type": "application/json"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                KIMI_API_URL,
                json=payload,
                headers=headers,
                timeout=60.0
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Kimi API error: {response.text}"
                )
            
            result = response.json()
            content = result["choices"][0]["message"]["content"]
            
            # Parse JSON response
            import json
            try:
                if "```json" in content:
                    content = content.split("```json")[1].split("```")[0]
                elif "```" in content:
                    content = content.split("```")[1].split("```")[0]
                
                parsed = json.loads(content)
                
                # Ensure all required fields
                return ChainOfThoughtResponse(
                    case_summary=parsed.get("case_summary", ""),
                    reasoning_chain=[
                        ReasoningStep(**step) for step in parsed.get("reasoning_chain", [])
                    ],
                    final_conclusion=parsed.get("final_conclusion", ""),
                    differential_diagnoses=parsed.get("differential_diagnoses", []),
                    confidence_level=parsed.get("confidence_level", 0.7),
                    teaching_points=parsed.get("teaching_points", []),
                    socratic_questions=parsed.get("socratic_questions", [])
                )
                
            except json.JSONDecodeError as e:
                # Fallback if JSON parsing fails
                return ChainOfThoughtResponse(
                    case_summary=request.clinical_case[:100],
                    reasoning_chain=[
                        ReasoningStep(
                            step_number=1,
                            title="Analysis",
                            content=content,
                            reasoning="Direct analysis",
                            confidence=0.6
                        )
                    ],
                    final_conclusion="See detailed analysis above",
                    differential_diagnoses=[],
                    confidence_level=0.6,
                    teaching_points=["Review case systematically"],
                    socratic_questions=["What are the key findings?"]
                )
                
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Reasoning error: {str(e)}")


@router.post("/socratic-dialog")
async def socratic_dialog(
    request: SocraticDialogRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Engage in Socratic questioning to deepen understanding
    """
    try:
        # Build conversation context
        conversation_text = ""
        for msg in request.conversation_history[-5:]:  # Last 5 exchanges
            role = msg.get("role", "unknown")
            content = msg.get("content", "")
            conversation_text += f"{role}: {content}\n"
        
        if request.student_response:
            conversation_text += f"student: {request.student_response}\n"
        
        depth_guidance = {
            1: "Ask foundational questions to assess basic understanding",
            2: "Probe for connections between concepts",
            3: "Challenge assumptions and ask for evidence",
            4: "Ask for application to novel situations",
            5: "Ask for synthesis and critical evaluation"
        }.get(request.depth_level, "Ask clarifying questions")
        
        payload = {
            "model": "moonshot-v1-128k",
            "messages": [
                {
                    "role": "system",
                    "content": f"""You are a Socratic tutor in medical education.
                    {depth_guidance}
                    
                    Rules:
                    - Ask open-ended questions
                    - Never give direct answers
                    - Guide student to discover knowledge
                    - Use hints when student struggles
                    - Acknowledge partial understanding"""
                },
                {
                    "role": "user",
                    "content": f"""Topic: {request.topic}

Conversation so far:
{conversation_text}

Generate the next Socratic question. Provide JSON format:
{{
    "question": "The question to ask",
    "hints": ["Hint 1", "Hint 2"],
    "expected_concepts": ["Concepts student should mention"],
    "next_steps": ["Possible follow-up paths"],
    "is_complete": false
}}"""
                }
            ],
            "temperature": 0.4,
            "max_tokens": 1500
        }
        
        headers = {
            "Authorization": f"Bearer {KIMI_API_KEY}",
            "Content-Type": "application/json"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                KIMI_API_URL,
                json=payload,
                headers=headers,
                timeout=30.0
            )
            
            result = response.json()
            content = result["choices"][0]["message"]["content"]
            
            # Parse response
            import json
            try:
                if "```json" in content:
                    content = content.split("```json")[1].split("```")[0]
                elif "```" in content:
                    content = content.split("```")[1].split("```")[0]
                
                parsed = json.loads(content)
                
                return SocraticDialogResponse(
                    question=parsed.get("question", "Can you explain what you understand so far?"),
                    hints=parsed.get("hints", []),
                    expected_concepts=parsed.get("expected_concepts", []),
                    next_steps=parsed.get("next_steps", []),
                    is_complete=parsed.get("is_complete", False)
                )
                
            except:
                return SocraticDialogResponse(
                    question=content.strip(),
                    hints=["Think about the key concepts", "Consider clinical examples"],
                    expected_concepts=[],
                    next_steps=["Explore related topics"],
                    is_complete=False
                )
                
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Socratic dialog error: {str(e)}")


@router.post("/diagnostic-pathway")
async def diagnostic_pathway(
    request: DiagnosticPathwayRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Guide through systematic diagnostic pathway
    """
    try:
        steps_order = ["history", "physical", "labs", "imaging", "diagnosis", "treatment"]
        current_idx = steps_order.index(request.current_step) if request.current_step in steps_order else 0
        completed_steps = steps_order[:current_idx]
        
        payload = {
            "model": "moonshot-v1-128k",
            "messages": [
                {
                    "role": "system",
                    "content": """You are guiding a medical student through diagnostic reasoning.
                    For each step, provide multiple reasonable options with pros/cons.
                    Help them understand what information to gather and why."""
                },
                {
                    "role": "user",
                    "content": f"""Patient presentation: {request.presentation}

Current step: {request.current_step}
Completed steps: {completed_steps}
Findings so far: {request.findings_so_far}

Provide JSON response:
{{
    "current_step": "{request.current_step}",
    "completed_steps": {completed_steps},
    "next_options": [
        {{
            "action": "What to do",
            "rationale": "Why this option",
            "expected_findings": ["Possible results"],
            "cost_benefit": "Risk/benefit analysis"
        }}
    ],
    "reasoning": "Overall reasoning for this stage",
    "key_considerations": ["Important factors to consider"]
}}"""
                }
            ],
            "temperature": 0.3,
            "max_tokens": 2000
        }
        
        headers = {
            "Authorization": f"Bearer {KIMI_API_KEY}",
            "Content-Type": "application/json"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                KIMI_API_URL,
                json=payload,
                headers=headers,
                timeout=30.0
            )
            
            result = response.json()
            content = result["choices"][0]["message"]["content"]
            
            import json
            try:
                if "```json" in content:
                    content = content.split("```json")[1].split("```")[0]
                elif "```" in content:
                    content = content.split("```")[1].split("```")[0]
                
                parsed = json.loads(content)
                return DiagnosticPathwayResponse(**parsed)
                
            except:
                return DiagnosticPathwayResponse(
                    current_step=request.current_step,
                    completed_steps=completed_steps,
                    next_options=[{
                        "action": "Continue with standard workup",
                        "rationale": "Systematic approach",
                        "expected_findings": ["Variable based on case"],
                        "cost_benefit": "Low risk, high information yield"
                    }],
                    reasoning="Proceed systematically through diagnostic algorithm",
                    key_considerations=["Patient safety", "Cost-effectiveness", "Clinical urgency"]
                )
                
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pathway error: {str(e)}")


@router.get("/reasoning-types")
async def get_reasoning_types():
    """Get available reasoning types"""
    return {
        "types": [
            {
                "id": "diagnostic",
                "name": "Diagnostic Reasoning",
                "description": "Step-by-step diagnostic process",
                "steps": ["History", "Physical", "Differential", "Workup", "Diagnosis"]
            },
            {
                "id": "treatment",
                "name": "Treatment Planning",
                "description": "Evidence-based treatment decisions",
                "steps": ["Assessment", "Options", "Selection", "Monitoring", "Adjustment"]
            },
            {
                "id": "pathophysiology",
                "name": "Pathophysiology",
                "description": "Disease mechanism explanation",
                "steps": ["Normal", "Disruption", "Cascade", "Manifestations", "Interventions"]
            }
        ]
    }