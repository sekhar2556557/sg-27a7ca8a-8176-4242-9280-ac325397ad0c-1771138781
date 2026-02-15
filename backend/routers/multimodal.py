"""
Multi-Modal AI Router for Medical Image Analysis
Supports X-rays, MRIs, CT scans, dermatology, pathology
"""

from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from fastapi.responses import JSONResponse
from typing import Optional, List, Dict, Any
import httpx
import base64
from io import BytesIO
from pydantic import BaseModel
import os
from database import get_db
from sqlalchemy.orm import Session
from routers.auth import get_current_user
from models import User

router = APIRouter(prefix="/api/multimodal", tags=["multimodal"])

KIMI_API_KEY = os.getenv("KIMI_API_KEY")
KIMI_VISION_URL = "https://api.moonshot.cn/v1/chat/completions"


class ImageAnalysisRequest(BaseModel):
    question: str
    image_type: str  # "xray", "mri", "ct", "dermatology", "pathology", "ecg"


class ImageAnalysisResponse(BaseModel):
    findings: str
    differential_diagnosis: List[str]
    recommendations: List[str]
    confidence_score: float
    urgency_level: str  # "low", "moderate", "high", "critical"
    relevant_literature: List[Dict[str, Any]]


class MedicalReport(BaseModel):
    patient_id: Optional[str]
    image_type: str
    clinical_history: Optional[str]
    analysis: ImageAnalysisResponse
    timestamp: str


# System prompts for different image types
IMAGE_PROMPTS = {
    "xray": """You are an expert radiologist analyzing chest X-rays. 
    Provide a structured report including:
    1. Technical quality assessment
    2. Systematic review (airways, lungs, heart, bones, soft tissues)
    3. Key findings with anatomical localization
    4. Differential diagnosis ranked by probability
    5. Recommendations for further imaging or clinical correlation
    
    Be specific about abnormalities and their significance. Use medical terminology appropriately.""",
    
    "mri": """You are a neuroradiologist interpreting MRI scans.
    Analyze sequences (T1, T2, FLAIR, DWI, contrast-enhanced).
    Identify:
    - Anatomical structures and variants
    - Signal abnormalities
    - Mass effects or structural shifts
    - Enhancement patterns
    - Diffusion restrictions
    
    Provide differential diagnoses based on imaging characteristics.""",
    
    "ct": """You are a radiologist analyzing CT scans.
    Evaluate:
    - Window settings appropriateness
    - Organ-specific findings
    - Contrast enhancement patterns
    - Density measurements (HU)
    - Multiplanar reconstruction findings
    
    Provide structured report with clinical recommendations.""",
    
    "dermatology": """You are a dermatologist analyzing skin images.
    Assess:
    - Lesion morphology (ABCDE criteria)
    - Pattern analysis
    - Color and texture
    - Border characteristics
    - Associated features
    
    Provide differential diagnosis and management recommendations.
    Include urgency assessment for potential malignancy.""",
    
    "pathology": """You are a pathologist analyzing microscopic images.
    Evaluate:
    - Cellular architecture
    - Nuclear features
    - Mitotic activity
    - Stromal characteristics
    - Special stain patterns
    
    Provide histopathological diagnosis and grading.
    Correlate with clinical findings.""",
    
    "ecg": """You are a cardiologist interpreting ECGs.
    Systematic analysis:
    1. Rhythm assessment (rate, regularity, P waves)
    2. Axis determination
    3. Intervals (PR, QRS, QT)
    4. Morphology (ST segments, T waves, Q waves)
    5. Comparison with previous ECGs
    
    Identify abnormalities and clinical significance.
    Provide urgency classification."""
}


@router.post("/analyze", response_model=ImageAnalysisResponse)
async def analyze_medical_image(
    image: UploadFile = File(...),
    question: str = Form("What are the key findings in this image?"),
    image_type: str = Form("xray"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Analyze medical images using Kimi K2 vision capabilities
    """
    try:
        # Validate image type
        if image_type not in IMAGE_PROMPTS:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid image type. Supported: {list(IMAGE_PROMPTS.keys())}"
            )
        
        # Read and encode image
        contents = await image.read()
        base64_image = base64.b64encode(contents).decode('utf-8')
        
        # Determine MIME type
        mime_type = image.content_type or "image/jpeg"
        
        # Prepare Kimi Vision API request
        system_prompt = IMAGE_PROMPTS[image_type]
        
        payload = {
            "model": "moonshot-v1-128k-vision-preview",
            "messages": [
                {
                    "role": "system",
                    "content": system_prompt
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type};base64,{base64_image}"
                            }
                        },
                        {
                            "type": "text",
                            "text": f"Question: {question}\n\nProvide analysis in JSON format with fields: findings (string), differential_diagnosis (list), recommendations (list), confidence_score (0-1), urgency_level (low/moderate/high/critical)"
                        }
                    ]
                }
            ],
            "temperature": 0.2,
            "max_tokens": 2000
        }
        
        headers = {
            "Authorization": f"Bearer {KIMI_API_KEY}",
            "Content-Type": "application/json"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                KIMI_VISION_URL,
                json=payload,
                headers=headers,
                timeout=60.0
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"Kimi Vision API error: {response.text}"
                )
            
            result = response.json()
            content = result["choices"][0]["message"]["content"]
            
            # Parse JSON response (with error handling)
            try:
                # Try to extract JSON from markdown code blocks if present
                if "```json" in content:
                    json_str = content.split("```json")[1].split("```")[0]
                elif "```" in content:
                    json_str = content.split("```")[1].split("```")[0]
                else:
                    json_str = content
                
                import json
                analysis = json.loads(json_str)
            except:
                # Fallback: structure the text response
                analysis = {
                    "findings": content,
                    "differential_diagnosis": ["See findings above"],
                    "recommendations": ["Clinical correlation recommended"],
                    "confidence_score": 0.7,
                    "urgency_level": "moderate"
                }
            
            # Search PubMed for relevant literature
            from routers.pubmed import search_pubmed_literature
            literature = []
            try:
                for diagnosis in analysis.get("differential_diagnosis", [])[:2]:
                    lit_results = await search_pubmed_literature(
                        f"{diagnosis} {image_type} imaging",
                        max_results=2
                    )
                    literature.extend(lit_results.get("articles", []))
            except:
                pass  # Non-critical
            
            return ImageAnalysisResponse(
                findings=analysis.get("findings", ""),
                differential_diagnosis=analysis.get("differential_diagnosis", []),
                recommendations=analysis.get("recommendations", []),
                confidence_score=float(analysis.get("confidence_score", 0.7)),
                urgency_level=analysis.get("urgency_level", "moderate"),
                relevant_literature=literature
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image analysis error: {str(e)}")


@router.post("/compare")
async def compare_images(
    image1: UploadFile = File(...),
    image2: UploadFile = File(...),
    comparison_type: str = Form("progression"),  # "progression", "bilateral", "prepost"
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Compare two medical images (e.g., before/after, left/right)
    """
    try:
        # Read both images
        contents1 = await image1.read()
        contents2 = await image2.read()
        
        base64_image1 = base64.b64encode(contents1).decode('utf-8')
        base64_image2 = base64.b64encode(contents2).decode('utf-8')
        
        mime_type1 = image1.content_type or "image/jpeg"
        mime_type2 = image2.content_type or "image/jpeg"
        
        comparison_prompts = {
            "progression": "Compare these two images showing disease progression or treatment response.",
            "bilateral": "Compare left and right sides for symmetry/asymmetry.",
            "prepost": "Compare pre-treatment and post-treatment images."
        }
        
        payload = {
            "model": "moonshot-v1-128k-vision-preview",
            "messages": [
                {
                    "role": "system",
                    "content": "You are a radiologist comparing medical images. Identify changes, improvements, or concerning findings."
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": f"{comparison_prompts.get(comparison_type, 'Compare these images:')}"
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type1};base64,{base64_image1}"
                            }
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type2};base64,{base64_image2}"
                            }
                        }
                    ]
                }
            ],
            "temperature": 0.3,
            "max_tokens": 1500
        }
        
        headers = {
            "Authorization": f"Bearer {KIMI_API_KEY}",
            "Content-Type": "application/json"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                KIMI_VISION_URL,
                json=payload,
                headers=headers,
                timeout=60.0
            )
            
            result = response.json()
            content = result["choices"][0]["message"]["content"]
            
            return {
                "comparison_type": comparison_type,
                "analysis": content,
                "key_changes": extract_key_changes(content),
                "clinical_significance": assess_significance(content)
            }
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Comparison error: {str(e)}")


def extract_key_changes(analysis: str) -> List[str]:
    """Extract key changes from analysis text"""
    # Simple extraction - could be enhanced with NLP
    changes = []
    lines = analysis.split('\n')
    for line in lines:
        if any(word in line.lower() for word in ['change', 'difference', 'improvement', 'worsening', 'increase', 'decrease']):
            changes.append(line.strip())
    return changes[:5]


def assess_significance(analysis: str) -> str:
    """Assess clinical significance"""
    text = analysis.lower()
    if any(word in text for word in ['critical', 'urgent', 'emergency', 'severe']):
        return "high"
    elif any(word in text for word in ['significant', 'important', 'notable']):
        return "moderate"
    else:
        return "low"


@router.get("/supported-types")
async def get_supported_image_types():
    """Get list of supported medical image types"""
    return {
        "types": [
            {
                "id": "xray",
                "name": "X-Ray",
                "description": "Chest, bone, and general radiography",
                "supported_formats": ["jpg", "jpeg", "png", "dicom"]
            },
            {
                "id": "mri",
                "name": "MRI",
                "description": "Magnetic resonance imaging",
                "supported_formats": ["jpg", "jpeg", "png", "dicom"]
            },
            {
                "id": "ct",
                "name": "CT Scan",
                "description": "Computed tomography",
                "supported_formats": ["jpg", "jpeg", "png", "dicom"]
            },
            {
                "id": "dermatology",
                "name": "Dermatology",
                "description": "Skin lesion photography",
                "supported_formats": ["jpg", "jpeg", "png"]
            },
            {
                "id": "pathology",
                "name": "Pathology",
                "description": "Microscopic slides",
                "supported_formats": ["jpg", "jpeg", "png"]
            },
            {
                "id": "ecg",
                "name": "ECG/EKG",
                "description": "Electrocardiogram strips",
                "supported_formats": ["jpg", "jpeg", "png", "pdf"]
            }
        ]
    }