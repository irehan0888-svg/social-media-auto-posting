import os
import base64
import httpx
from typing import Optional, Dict, Any, List
from openai import OpenAI
from app.core.config import settings

# Initialize clients
openai_client = OpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None

# Social media dimensions
PLATFORM_DIMENSIONS = {
    "instagram_post": (1080, 1080),
    "instagram_story": (1080, 1920),
    "instagram_reels": (1080, 1920),
    "facebook_post": (1200, 630),
    "facebook_story": (1080, 1920),
    "linkedin_post": (1200, 627),
    "linkedin_story": (1080, 1920),
    "x_post": (1600, 900),
    "pinterest_pin": (1000, 1500),
    "youtube_thumbnail": (1280, 720),
    "youtube_banner": (2560, 1440),
}

ASPECT_RATIOS = {
    "1:1": (1024, 1024),
    "4:5": (1024, 1280),
    "9:16": (1024, 1820),
    "16:9": (1792, 1024),
    "3:4": (1024, 1365),
}

async def generate_image_dalle(
    prompt: str,
    size: str = "1024x1024",
    quality: str = "standard",
    style: str = "vivid",
    n: int = 1,
) -> Dict[str, Any]:
    """Generate image using OpenAI DALL-E 3."""
    if not openai_client:
        return {"error": "OpenAI API key not configured. Please add OPENAI_API_KEY to environment variables."}

    try:
        response = openai_client.images.generate(
            model="dall-e-3",
            prompt=prompt,
            size=size,
            quality=quality,
            style=style,
            n=n,
            response_format="url",
        )

        images = []
        for img in response.data:
            images.append({
                "url": img.url,
                "revised_prompt": img.revised_prompt,
            })

        return {
            "images": images,
            "provider": "openai-dalle",
            "model": "dall-e-3",
            "credits_used": n,
        }
    except Exception as e:
        return {"error": str(e)}

async def generate_image_gpt4v(
    prompt: str,
    size: str = "1024x1024",
) -> Dict[str, Any]:
    """Generate image using GPT-4 Vision (if available) - placeholder for future."""
    return {"error": "GPT-4V image generation not yet available"}

def get_dimensions(platform: str, aspect_ratio: Optional[str] = None) -> tuple:
    """Get image dimensions for platform or aspect ratio."""
    if platform in PLATFORM_DIMENSIONS:
        return PLATFORM_DIMENSIONS[platform]
    if aspect_ratio and aspect_ratio in ASPECT_RATIOS:
        return ASPECT_RATIOS[aspect_ratio]
    return (1024, 1024)  # Default square

async def download_and_upload_image(
    image_url: str,
    s3_client,
    bucket: str,
    key: str,
) -> str:
    """Download image from URL and upload to S3."""
    async with httpx.AsyncClient() as client:
        response = await client.get(image_url)
        response.raise_for_status()
        image_data = response.content

    s3_client.put_object(
        Bucket=bucket,
        Key=key,
        Body=image_data,
        ContentType="image/png",
    )

    return f"https://{bucket}.s3.{settings.AWS_REGION}.amazonaws.com/{key}"

def get_template_categories() -> List[Dict[str, Any]]:
    """Get available design template categories."""
    return [
        {"id": "post", "name": "Social Post", "platforms": ["instagram", "facebook", "linkedin", "x", "pinterest"]},
        {"id": "story", "name": "Story", "platforms": ["instagram", "facebook", "linkedin"]},
        {"id": "reels", "name": "Reels Cover", "platforms": ["instagram", "facebook"]},
        {"id": "ad", "name": "Ad Creative", "platforms": ["facebook", "instagram", "linkedin", "x"]},
        {"id": "banner", "name": "Banner/Header", "platforms": ["linkedin", "youtube", "x", "facebook"]},
        {"id": "thumbnail", "name": "Thumbnail", "platforms": ["youtube"]},
        {"id": "carousel", "name": "Carousel Slide", "platforms": ["instagram", "linkedin"]},
    ]

def get_platform_dimensions(platform: str, category: str) -> tuple:
    """Get standard dimensions for platform + category combination."""
    key = f"{platform}_{category}"
    return PLATFORM_DIMENSIONS.get(key, (1080, 1080))