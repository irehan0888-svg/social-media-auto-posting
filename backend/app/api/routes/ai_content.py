from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from app.api import deps
from app.models.models import User, Brand
from app.services.ai_service import (
    generate_content,
    rewrite_content,
    generate_hashtags,
    generate_image_prompt,
    TONE_OPTIONS,
    LANGUAGE_OPTIONS,
    SYSTEM_PROMPTS,
)

router = APIRouter()

# Request/Response Models
class ContentGenerationRequest(BaseModel):
    prompt: str
    content_type: str
    brand_id: Optional[int] = None
    tone: str = "professional"
    language: str = "English"
    platform: str = "general"
    length: str = "medium"
    provider: str = "openai"
    temperature: float = 0.7

class RewriteRequest(BaseModel):
    content: str
    instruction: str
    provider: str = "openai"

class HashtagRequest(BaseModel):
    topic: str
    platform: str = "instagram"
    count: int = 15
    provider: str = "openai"

class ImagePromptRequest(BaseModel):
    description: str
    style: str = "professional"
    aspect_ratio: str = "1:1"
    brand_id: Optional[int] = None

class ContentResponse(BaseModel):
    content: str
    provider: str
    model: str
    usage: dict

@router.get("/content-types")
def get_content_types() -> dict:
    """Get available content types for generation."""
    return {
        "content_types": list(SYSTEM_PROMPTS.keys()),
        "tones": TONE_OPTIONS,
        "languages": LANGUAGE_OPTIONS,
    }

@router.post("/generate", response_model=ContentResponse)
async def generate_ai_content(
    request: ContentGenerationRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> ContentResponse:
    """Generate AI content based on prompt and parameters."""

    # Get brand context if provided
    brand_context = None
    if request.brand_id:
        brand = db.query(Brand).filter(
            Brand.id == request.brand_id,
            Brand.owner_id == current_user.id
        ).first()
        if brand:
            brand_context = {
                "name": brand.name,
                "description": brand.description,
                "tone": brand.tone,
                "target_audience": brand.target_audience,
                "keywords": brand.keywords,
            }

    result = await generate_content(
        prompt=request.prompt,
        content_type=request.content_type,
        brand_context=brand_context,
        tone=request.tone,
        language=request.language,
        platform=request.platform,
        length=request.length,
        provider=request.provider,
        temperature=request.temperature,
    )

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    return ContentResponse(**result)

@router.post("/rewrite", response_model=ContentResponse)
async def rewrite_ai_content(
    request: RewriteRequest,
    current_user: User = Depends(deps.get_current_active_user),
) -> ContentResponse:
    """Rewrite/improve existing content."""

    result = await rewrite_content(
        content=request.content,
        instruction=request.instruction,
        provider=request.provider,
    )

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    return ContentResponse(**result)

@router.post("/hashtags", response_model=ContentResponse)
async def generate_ai_hashtags(
    request: HashtagRequest,
    current_user: User = Depends(deps.get_current_active_user),
) -> ContentResponse:
    """Generate relevant hashtags for a topic."""

    result = await generate_hashtags(
        topic=request.topic,
        platform=request.platform,
        count=request.count,
        provider=request.provider,
    )

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    return ContentResponse(**result)

@router.post("/image-prompt")
async def generate_ai_image_prompt(
    request: ImagePromptRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Generate optimized prompt for AI image generation."""

    brand_context = None
    if request.brand_id:
        brand = db.query(Brand).filter(
            Brand.id == request.brand_id,
            Brand.owner_id == current_user.id
        ).first()
        if brand:
            brand_context = {
                "name": brand.name,
                "colors": "brand colors",  # Could be expanded
            }

    prompt = await generate_image_prompt(
        description=request.description,
        style=request.style,
        aspect_ratio=request.aspect_ratio,
        brand_context=brand_context,
    )

    return {"prompt": prompt}