import os
import json
from typing import Optional, List, Dict, Any
from openai import OpenAI
from anthropic import Anthropic
from app.core.config import settings

# Initialize clients
openai_client = OpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None
anthropic_client = Anthropic(api_key=settings.ANTHROPIC_API_KEY) if settings.ANTHROPIC_API_KEY else None

# Content Generation Prompts
SYSTEM_PROMPTS = {
    "facebook_post": "You are an expert social media copywriter specializing in Facebook posts. Create engaging, authentic content that drives engagement.",
    "instagram_caption": "You are an expert Instagram content creator. Write captions that are visually descriptive, use relevant hashtags, and encourage engagement.",
    "instagram_reels": "You are an expert at creating viral Instagram Reels descriptions. Write hooks that grab attention in the first 3 seconds.",
    "linkedin_post": "You are a professional LinkedIn content strategist. Write thoughtful, authoritative posts that build professional brand and network.",
    "x_post": "You are an expert at writing viral X (Twitter) posts. Concise, punchy, with strong hooks and clear calls to action.",
    "pinterest_description": "You are a Pinterest SEO expert. Write keyword-rich descriptions that drive traffic and saves.",
    "youtube_title": "You are a YouTube title expert. Create click-worthy, SEO-optimized titles under 100 characters.",
    "youtube_description": "You are a YouTube description writer. Create SEO-optimized descriptions with timestamps, links, and CTAs.",
    "product_description": "You are an e-commerce copywriter. Write persuasive product descriptions that convert browsers to buyers.",
    "marketing_ad": "You are a direct response copywriter. Write high-converting ad copy with strong hooks and clear CTAs.",
    "promotional_campaign": "You are a campaign strategist. Create cohesive multi-post campaign content.",
    "business_content": "You are a business content writer. Create professional, authoritative content for business audiences.",
    "hashtags": "You are a hashtag strategist. Generate relevant, high-reach hashtags for the given platform and niche.",
    "headlines": "You are a headline expert. Write compelling headlines that drive clicks and engagement.",
    "hooks": "You are a hook writer. Create irresistible opening lines that stop the scroll.",
    "calls_to_action": "You are a CTA specialist. Write clear, compelling calls to action that drive specific actions.",
    "video_script": "You are a video script writer. Create engaging scripts with clear structure, hooks, and CTAs.",
    "content_calendar": "You are a content strategist. Create strategic content calendars aligned with business goals.",
}

PLATFORM_LIMITS = {
    "facebook_post": 63206,
    "instagram_caption": 2200,
    "instagram_reels": 2200,
    "linkedin_post": 3000,
    "x_post": 280,
    "pinterest_description": 500,
    "youtube_title": 100,
    "youtube_description": 5000,
}

TONE_OPTIONS = [
    "professional", "casual", "friendly", "authoritative", "playful",
    "inspirational", "educational", "promotional", "conversational", "minimalist"
]

LANGUAGE_OPTIONS = [
    "English", "Urdu", "Roman Urdu", "Spanish", "French", "German",
    "Arabic", "Hindi", "Portuguese", "Italian", "Japanese", "Korean"
]

async def generate_content(
    prompt: str,
    content_type: str,
    brand_context: Optional[Dict] = None,
    tone: str = "professional",
    language: str = "English",
    platform: str = "general",
    length: str = "medium",
    provider: str = "openai",
    temperature: float = 0.7,
) -> Dict[str, Any]:
    """
    Generate content using AI providers.
    """
    # Build system prompt
    system_prompt = SYSTEM_PROMPTS.get(content_type, SYSTEM_PROMPTS["facebook_post"])

    # Add brand context
    if brand_context:
        system_prompt += f"\n\nBrand Context:\n"
        system_prompt += f"- Name: {brand_context.get('name', '')}\n"
        system_prompt += f"- Description: {brand_context.get('description', '')}\n"
        system_prompt += f"- Tone: {brand_context.get('tone', '')}\n"
        system_prompt += f"- Target Audience: {brand_context.get('target_audience', '')}\n"
        system_prompt += f"- Keywords: {brand_context.get('keywords', '')}\n"

    # Add constraints
    system_prompt += f"\n\nConstraints:\n"
    system_prompt += f"- Tone: {tone}\n"
    system_prompt += f"- Language: {language}\n"
    system_prompt += f"- Platform: {platform}\n"
    system_prompt += f"- Length: {length}\n"

    if platform in PLATFORM_LIMITS:
        system_prompt += f"- Character Limit: {PLATFORM_LIMITS[platform]}\n"

    user_prompt = f"Create a {content_type.replace('_', ' ')} based on this brief: {prompt}"

    try:
        if provider == "anthropic" and anthropic_client:
            return await _generate_anthropic(system_prompt, user_prompt, temperature)
        elif openai_client:
            return await _generate_openai(system_prompt, user_prompt, temperature)
        else:
            return {"error": "No AI provider configured. Please add OPENAI_API_KEY or ANTHROPIC_API_KEY to environment variables."}
    except Exception as e:
        return {"error": str(e)}

async def _generate_openai(system_prompt: str, user_prompt: str, temperature: float) -> Dict[str, Any]:
    response = openai_client.chat.completions.create(
        model="gpt-4-turbo-preview",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=temperature,
        max_tokens=2000,
    )
    return {
        "content": response.choices[0].message.content,
        "provider": "openai",
        "model": "gpt-4-turbo-preview",
        "usage": {
            "prompt_tokens": response.usage.prompt_tokens,
            "completion_tokens": response.usage.completion_tokens,
            "total_tokens": response.usage.total_tokens,
        }
    }

async def _generate_anthropic(system_prompt: str, user_prompt: str, temperature: float) -> Dict[str, Any]:
    response = anthropic_client.messages.create(
        model="claude-3-opus-20240229",
        system=system_prompt,
        messages=[{"role": "user", "content": user_prompt}],
        temperature=temperature,
        max_tokens=2000,
    )
    return {
        "content": response.content[0].text,
        "provider": "anthropic",
        "model": "claude-3-opus-20240229",
        "usage": {
            "input_tokens": response.usage.input_tokens,
            "output_tokens": response.usage.output_tokens,
        }
    }

async def rewrite_content(
    content: str,
    instruction: str,
    provider: str = "openai",
) -> Dict[str, Any]:
    """Rewrite/improve existing content."""
    system_prompt = f"You are an expert content editor. {instruction}"
    user_prompt = f"Original content:\n{content}\n\nRewrite this content following the instruction above."

    try:
        if provider == "anthropic" and anthropic_client:
            return await _generate_anthropic(system_prompt, user_prompt, 0.5)
        elif openai_client:
            return await _generate_openai(system_prompt, user_prompt, 0.5)
        else:
            return {"error": "No AI provider configured"}
    except Exception as e:
        return {"error": str(e)}

async def generate_hashtags(
    topic: str,
    platform: str = "instagram",
    count: int = 15,
    provider: str = "openai",
) -> Dict[str, Any]:
    """Generate relevant hashtags."""
    system_prompt = f"You are a hashtag strategist for {platform}. Generate {count} relevant, high-reach hashtags for the given topic. Return only the hashtags separated by spaces."
    user_prompt = f"Topic: {topic}"

    try:
        if provider == "anthropic" and anthropic_client:
            return await _generate_anthropic(system_prompt, user_prompt, 0.3)
        elif openai_client:
            return await _generate_openai(system_prompt, user_prompt, 0.3)
        else:
            return {"error": "No AI provider configured"}
    except Exception as e:
        return {"error": str(e)}

async def generate_image_prompt(
    description: str,
    style: str = "professional",
    aspect_ratio: str = "1:1",
    brand_context: Optional[Dict] = None,
) -> str:
    """Generate optimized image generation prompt."""
    prompt = f"Create a {style} social media image: {description}. Aspect ratio: {aspect_ratio}."

    if brand_context:
        prompt += f"\nBrand colors: {brand_context.get('colors', 'professional')}. "
        prompt += f"Include brand logo subtly. "

    prompt += " High quality, professional lighting, modern aesthetic."
    return prompt