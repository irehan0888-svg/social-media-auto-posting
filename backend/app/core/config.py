import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # App settings
    PROJECT_NAME: str = "ContentMachine 365"
    API_V1_STR: str = "/api/v1"

    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "changeme-please-generate-a-secure-key")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    ALGORITHM: str = "HS256"

    # MongoDB
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB: str = os.getenv("MONGODB_DB", "contentmachine")

    # Redis (for caching/rate limiting - use Upstash for Vercel)
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # AI Providers
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    ANTHROPIC_API_KEY: str = os.getenv("ANTHROPIC_API_KEY", "")

    # Storage (AWS S3)
    AWS_ACCESS_KEY_ID: str = os.getenv("AWS_ACCESS_KEY_ID", "")
    AWS_SECRET_ACCESS_KEY: str = os.getenv("AWS_SECRET_ACCESS_KEY", "")
    S3_BUCKET_NAME: str = os.getenv("S3_BUCKET_NAME", "contentmachine-media")
    AWS_REGION: str = os.getenv("AWS_REGION", "us-east-1")

    # Stripe
    STRIPE_SECRET_KEY: str = os.getenv("STRIPE_SECRET_KEY", "")
    STRIPE_PUBLISHABLE_KEY: str = os.getenv("STRIPE_PUBLISHABLE_KEY", "")
    STRIPE_WEBHOOK_SECRET: str = os.getenv("STRIPE_WEBHOOK_SECRET", "")
    STRIPE_PRICE_STARTER_MONTHLY: str = os.getenv("STRIPE_PRICE_STARTER_MONTHLY", "")
    STRIPE_PRICE_STARTER_YEARLY: str = os.getenv("STRIPE_PRICE_STARTER_YEARLY", "")
    STRIPE_PRICE_PROFESSIONAL_MONTHLY: str = os.getenv("STRIPE_PRICE_PROFESSIONAL_MONTHLY", "")
    STRIPE_PRICE_PROFESSIONAL_YEARLY: str = os.getenv("STRIPE_PRICE_PROFESSIONAL_YEARLY", "")
    STRIPE_PRICE_AGENCY_MONTHLY: str = os.getenv("STRIPE_PRICE_AGENCY_MONTHLY", "")
    STRIPE_PRICE_AGENCY_YEARLY: str = os.getenv("STRIPE_PRICE_AGENCY_YEARLY", "")

settings = Settings()