from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel

from app.api import deps
from app.models.models import User, Brand
from app.models.creative import MediaFile, GeneratedImage, DesignTemplate
from app.services.creative_service import (
    generate_image_dalle,
    get_dimensions,
    get_template_categories,
    get_platform_dimensions,
)

router = APIRouter()

# Request/Response Models
class ImageGenerationRequest(BaseModel):
    prompt: str
    brand_id: Optional[int] = None
    platform: Optional[str] = None
    aspect_ratio: str = "1:1"
    style: str = "vivid"
    quality: str = "standard"
    n: int = 1

class TemplateCreateRequest(BaseModel):
    name: str
    description: Optional[str] = None
    category: str
    platform: str
    width: int
    height: int
    template_data: dict
    thumbnail_url: Optional[str] = None
    is_public: bool = False

class TemplateUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    platform: Optional[str] = None
    template_data: Optional[dict] = None
    thumbnail_url: Optional[str] = None
    is_public: Optional[bool] = None

@router.get("/dimensions")
def get_platform_dimensions_endpoint() -> dict:
    """Get standard dimensions for all platforms."""
    from app.services.creative_service import PLATFORM_DIMENSIONS, ASPECT_RATIOS
    return {
        "platforms": PLATFORM_DIMENSIONS,
        "aspect_ratios": ASPECT_RATIOS,
    }

@router.get("/template-categories")
def get_template_categories_endpoint() -> dict:
    """Get available template categories."""
    return {"categories": get_template_categories()}

@router.post("/generate-image")
async def generate_image(
    request: ImageGenerationRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Generate AI image using DALL-E 3."""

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
            }

    # Determine dimensions
    width, height = get_dimensions(request.platform, request.aspect_ratio)
    size = f"{width}x{height}"

    # Build enhanced prompt
    enhanced_prompt = request.prompt
    if brand_context:
        enhanced_prompt += f" Brand: {brand_context['name']}."

    result = await generate_image_dalle(
        prompt=enhanced_prompt,
        size=size,
        quality=request.quality,
        style=request.style,
        n=request.n,
    )

    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])

    # Save generated images to database
    saved_images = []
    for img in result["images"]:
        generated = GeneratedImage(
            owner_id=current_user.id,
            brand_id=request.brand_id,
            prompt=request.prompt,
            revised_prompt=img.get("revised_prompt"),
            image_url=img["url"],
            provider=result["provider"],
            model=result["model"],
            width=width,
            height=height,
            credits_used=result["credits_used"] // request.n,
        )
        db.add(generated)
        saved_images.append(generated)

    db.commit()
    for img in saved_images:
        db.refresh(img)

    return {
        "images": [
            {
                "id": img.id,
                "url": img.image_url,
                "revised_prompt": img.revised_prompt,
                "width": img.width,
                "height": img.height,
            }
            for img in saved_images
        ],
        "provider": result["provider"],
        "model": result["model"],
        "credits_used": result["credits_used"],
    }

@router.get("/generated-images")
def get_generated_images(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
    skip: int = 0,
    limit: int = 50,
) -> dict:
    """Get user's generated images."""
    images = db.query(GeneratedImage).filter(
        GeneratedImage.owner_id == current_user.id
    ).order_by(GeneratedImage.created_at.desc()).offset(skip).limit(limit).all()

    return {
        "images": [
            {
                "id": img.id,
                "prompt": img.prompt,
                "revised_prompt": img.revised_prompt,
                "image_url": img.image_url,
                "provider": img.provider,
                "model": img.model,
                "width": img.width,
                "height": img.height,
                "style": img.style,
                "aspect_ratio": img.aspect_ratio,
                "credits_used": img.credits_used,
                "created_at": img.created_at.isoformat(),
            }
            for img in images
        ]
    }

# Template endpoints
@router.post("/templates")
def create_template(
    request: TemplateCreateRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Create a new design template."""
    template = DesignTemplate(
        owner_id=current_user.id,
        **request.dict(),
    )
    db.add(template)
    db.commit()
    db.refresh(template)
    return {"id": template.id, "message": "Template created successfully"}

@router.get("/templates")
def get_templates(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
    category: Optional[str] = None,
    platform: Optional[str] = None,
    is_public: Optional[bool] = None,
) -> dict:
    """Get user's design templates."""
    query = db.query(DesignTemplate).filter(DesignTemplate.owner_id == current_user.id)

    if category:
        query = query.filter(DesignTemplate.category == category)
    if platform:
        query = query.filter(DesignTemplate.platform == platform)
    if is_public is not None:
        query = query.filter(DesignTemplate.is_public == is_public)

    templates = query.order_by(DesignTemplate.updated_at.desc()).all()

    return {
        "templates": [
            {
                "id": t.id,
                "name": t.name,
                "description": t.description,
                "category": t.category,
                "platform": t.platform,
                "width": t.width,
                "height": t.height,
                "thumbnail_url": t.thumbnail_url,
                "is_public": t.is_public,
                "created_at": t.created_at.isoformat(),
                "updated_at": t.updated_at.isoformat(),
            }
            for t in templates
        ]
    }

@router.get("/templates/{template_id}")
def get_template(
    template_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Get a specific template with full data."""
    template = db.query(DesignTemplate).filter(
        DesignTemplate.id == template_id,
        DesignTemplate.owner_id == current_user.id
    ).first()

    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    return {
        "id": template.id,
        "name": template.name,
        "description": template.description,
        "category": template.category,
        "platform": template.platform,
        "width": template.width,
        "height": template.height,
        "template_data": template.template_data,
        "thumbnail_url": template.thumbnail_url,
        "is_public": template.is_public,
        "created_at": template.created_at.isoformat(),
        "updated_at": template.updated_at.isoformat(),
    }

@router.put("/templates/{template_id}")
def update_template(
    template_id: int,
    request: TemplateUpdateRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Update a design template."""
    template = db.query(DesignTemplate).filter(
        DesignTemplate.id == template_id,
        DesignTemplate.owner_id == current_user.id
    ).first()

    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    update_data = request.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(template, key, value)

    db.commit()
    db.refresh(template)
    return {"message": "Template updated successfully"}

@router.delete("/templates/{template_id}")
def delete_template(
    template_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Delete a design template."""
    template = db.query(DesignTemplate).filter(
        DesignTemplate.id == template_id,
        DesignTemplate.owner_id == current_user.id
    ).first()

    if not template:
        raise HTTPException(status_code=404, detail="Template not found")

    db.delete(template)
    db.commit()
    return {"message": "Template deleted successfully"}