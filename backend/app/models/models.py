from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field
from bson import ObjectId
from typing import Any

# Custom ObjectId field for Pydantic
class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")

# Base Models
class MongoBaseModel(BaseModel):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# ==================== USER ====================
class User(MongoBaseModel):
    email: EmailStr
    hashed_password: str
    full_name: Optional[str] = None
    is_active: bool = True
    is_verified: bool = False
    is_superuser: bool = False

    class Config:
        collection_name = "users"

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: Optional[str] = None

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    password: Optional[str] = None
    is_active: Optional[bool] = None
    is_verified: Optional[bool] = None

class UserInDB(User):
    pass

# ==================== ORGANIZATION ====================
class Organization(MongoBaseModel):
    name: str
    slug: str
    subscription_plan: str = "starter"
    owner_id: PyObjectId

    class Config:
        collection_name = "organizations"

class OrganizationCreate(BaseModel):
    name: str
    slug: str

class OrganizationUpdate(BaseModel):
    name: Optional[str] = None
    subscription_plan: Optional[str] = None

# ==================== MEMBERSHIP ====================
class Membership(MongoBaseModel):
    user_id: PyObjectId
    organization_id: PyObjectId
    role: str = "member"  # owner, admin, member

    class Config:
        collection_name = "memberships"

# ==================== BRAND ====================
class Brand(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    name: str
    description: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    tone: Optional[str] = None
    target_audience: Optional[str] = None
    keywords: Optional[str] = None
    colors: Optional[Dict[str, str]] = None

    class Config:
        collection_name = "brands"

class BrandCreate(BaseModel):
    name: str
    description: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    tone: Optional[str] = None
    target_audience: Optional[str] = None
    keywords: Optional[str] = None
    colors: Optional[Dict[str, str]] = None

class BrandUpdate(BrandCreate):
    pass

# ==================== SOCIAL ACCOUNT ====================
class SocialAccount(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    brand_id: Optional[PyObjectId] = None
    platform: str  # facebook, instagram, linkedin, twitter, pinterest, youtube
    platform_account_id: str
    account_name: str
    account_username: Optional[str] = None
    profile_picture_url: Optional[str] = None
    access_token: str  # Encrypted in production
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    scopes: Optional[str] = None
    is_active: bool = True
    metadata: Optional[Dict[str, Any]] = None

    class Config:
        collection_name = "social_accounts"

class SocialAccountCreate(BaseModel):
    platform: str
    platform_account_id: str
    account_name: str
    account_username: Optional[str] = None
    profile_picture_url: Optional[str] = None
    access_token: str
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    scopes: Optional[str] = None
    brand_id: Optional[str] = None

# ==================== POST ====================
class Post(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    brand_id: Optional[PyObjectId] = None
    content: str
    media_file_ids: Optional[List[str]] = None
    platforms: List[str] = []
    social_account_ids: List[PyObjectId] = []
    scheduled_at: Optional[datetime] = None
    published_at: Optional[datetime] = None
    status: str = "draft"  # draft, scheduled, publishing, published, failed
    error_message: Optional[str] = None
    publish_history: Optional[Dict[str, Any]] = None
    is_recurring: bool = False
    recurring_config: Optional[Dict[str, Any]] = None

    class Config:
        collection_name = "posts"

class PostCreate(BaseModel):
    content: str
    platforms: List[str]
    social_account_ids: List[str]
    brand_id: Optional[str] = None
    media_file_ids: Optional[List[str]] = None
    scheduled_at: Optional[datetime] = None
    is_recurring: bool = False
    recurring_config: Optional[Dict[str, Any]] = None

class PostUpdate(BaseModel):
    content: Optional[str] = None
    platforms: Optional[List[str]] = None
    social_account_ids: Optional[List[str]] = None
    brand_id: Optional[str] = None
    media_file_ids: Optional[List[str]] = None
    scheduled_at: Optional[datetime] = None
    status: Optional[str] = None

# ==================== CAMPAIGN ====================
class Campaign(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    brand_id: Optional[PyObjectId] = None
    name: str
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: str = "active"
    post_ids: List[PyObjectId] = []

    class Config:
        collection_name = "campaigns"

# ==================== MEDIA FILE ====================
class MediaFile(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    filename: str
    original_filename: str
    file_path: str
    file_url: Optional[str] = None
    file_size: int
    mime_type: str
    width: Optional[int] = None
    height: Optional[int] = None
    duration: Optional[float] = None
    folder: Optional[str] = None
    tags: Optional[List[str]] = None
    is_ai_generated: bool = False
    generation_prompt: Optional[str] = None
    generation_provider: Optional[str] = None

    class Config:
        collection_name = "media_files"

# ==================== GENERATED IMAGE ====================
class GeneratedImage(MongoBaseModel):
    owner_id: PyObjectId
    brand_id: Optional[PyObjectId] = None
    prompt: str
    revised_prompt: Optional[str] = None
    image_url: str
    provider: str
    model: str
    width: int
    height: int
    style: Optional[str] = None
    aspect_ratio: Optional[str] = None
    credits_used: int = 1

    class Config:
        collection_name = "generated_images"

# ==================== DESIGN TEMPLATE ====================
class DesignTemplate(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    name: str
    description: Optional[str] = None
    category: str
    platform: str
    width: int
    height: int
    template_data: Dict[str, Any]
    thumbnail_url: Optional[str] = None
    is_public: bool = False

    class Config:
        collection_name = "design_templates"

# ==================== AUTOMATION ====================
class AutomationWorkflow(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    brand_id: Optional[PyObjectId] = None
    name: str
    description: Optional[str] = None
    trigger_type: str  # schedule, webhook, social_event, manual
    trigger_config: Dict[str, Any]
    workflow_data: Dict[str, Any]
    is_active: bool = True
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    run_count: int = 0

    class Config:
        collection_name = "automation_workflows"

class AutomationExecution(MongoBaseModel):
    workflow_id: PyObjectId
    status: str = "pending"
    trigger_data: Optional[Dict[str, Any]] = None
    result_data: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    started_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None

    class Config:
        collection_name = "automation_executions"

# ==================== ANALYTICS ====================
class SocialAnalytics(MongoBaseModel):
    owner_id: PyObjectId
    social_account_id: PyObjectId
    platform: str
    date: datetime
    followers: Optional[int] = None
    following: Optional[int] = None
    posts_count: Optional[int] = None
    impressions: Optional[int] = None
    reach: Optional[int] = None
    likes: Optional[int] = None
    comments: Optional[int] = None
    shares: Optional[int] = None
    clicks: Optional[int] = None
    profile_views: Optional[int] = None
    video_views: Optional[int] = None
    engagement_rate: Optional[float] = None
    raw_data: Optional[Dict[str, Any]] = None

    class Config:
        collection_name = "social_analytics"

class PostAnalytics(MongoBaseModel):
    owner_id: PyObjectId
    post_id: PyObjectId
    social_account_id: PyObjectId
    platform: str
    platform_post_id: str
    impressions: Optional[int] = None
    reach: Optional[int] = None
    likes: Optional[int] = None
    comments: Optional[int] = None
    shares: Optional[int] = None
    clicks: Optional[int] = None
    engagement_rate: Optional[float] = None
    video_views: Optional[int] = None
    raw_data: Optional[Dict[str, Any]] = None
    fetched_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        collection_name = "post_analytics"

# ==================== BILLING ====================
class SubscriptionPlan(MongoBaseModel):
    name: str
    display_name: str
    description: Optional[str] = None
    price_monthly: float
    price_yearly: float
    stripe_price_id_monthly: Optional[str] = None
    stripe_price_id_yearly: Optional[str] = None
    features: Dict[str, Any]
    limits: Dict[str, Any]
    is_active: bool = True
    sort_order: int = 0

    class Config:
        collection_name = "subscription_plans"

class Subscription(MongoBaseModel):
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    plan_id: PyObjectId
    status: str = "active"  # active, past_due, canceled, trialing
    billing_cycle: str = "monthly"
    current_period_start: datetime
    current_period_end: datetime
    cancel_at_period_end: bool = False
    canceled_at: Optional[datetime] = None
    trial_end: Optional[datetime] = None
    stripe_customer_id: Optional[str] = None
    stripe_subscription_id: Optional[str] = None
    stripe_price_id: Optional[str] = None

    class Config:
        collection_name = "subscriptions"

class Invoice(MongoBaseModel):
    subscription_id: PyObjectId
    owner_id: PyObjectId
    stripe_invoice_id: Optional[str] = None
    invoice_number: str
    amount: float
    currency: str = "USD"
    status: str = "pending"
    invoice_url: Optional[str] = None
    pdf_url: Optional[str] = None
    period_start: datetime
    period_end: datetime
    paid_at: Optional[datetime] = None

    class Config:
        collection_name = "invoices"

class UsageRecord(MongoBaseModel):
    owner_id: PyObjectId
    subscription_id: Optional[PyObjectId] = None
    metric: str
    quantity: int = 1
    period_start: datetime
    period_end: datetime

    class Config:
        collection_name = "usage_records"