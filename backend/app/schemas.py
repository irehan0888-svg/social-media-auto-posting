from typing import Optional, List
from pydantic import BaseModel, EmailStr
from datetime import datetime
from bson import ObjectId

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

# --- Token ---
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenPayload(BaseModel):
    sub: Optional[str] = None

# --- User ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    is_active: Optional[bool] = True
    is_verified: Optional[bool] = False
    is_superuser: Optional[bool] = False

class UserCreate(UserBase):
    password: str

class UserUpdate(UserBase):
    password: Optional[str] = None

class UserInDBBase(UserBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class User(UserInDBBase):
    pass

# --- Organization ---
class OrganizationBase(BaseModel):
    name: str
    slug: str

class OrganizationCreate(OrganizationBase):
    pass

class OrganizationUpdate(BaseModel):
    name: Optional[str] = None
    subscription_plan: Optional[str] = None

class Organization(OrganizationBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    owner_id: PyObjectId
    subscription_plan: str
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# --- Brand ---
class BrandBase(BaseModel):
    name: str
    description: Optional[str] = None
    website: Optional[str] = None
    tone: Optional[str] = None
    target_audience: Optional[str] = None
    keywords: Optional[str] = None
    logo_url: Optional[str] = None
    colors: Optional[dict] = None

class BrandCreate(BrandBase):
    pass

class BrandUpdate(BrandBase):
    pass

class Brand(BrandBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# --- Social Account ---
class SocialAccountBase(BaseModel):
    platform: str
    platform_account_id: str
    account_name: str
    account_username: Optional[str] = None
    profile_picture_url: Optional[str] = None
    access_token: str
    refresh_token: Optional[str] = None
    token_expires_at: Optional[datetime] = None
    scopes: Optional[str] = None
    is_active: bool = True
    brand_id: Optional[str] = None

class SocialAccountCreate(SocialAccountBase):
    pass

class SocialAccount(SocialAccountBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    brand_id: Optional[PyObjectId] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# --- Post ---
class PostBase(BaseModel):
    content: str
    platforms: List[str]
    social_account_ids: List[str]
    brand_id: Optional[str] = None
    media_file_ids: Optional[List[str]] = None
    scheduled_at: Optional[datetime] = None
    is_recurring: bool = False
    recurring_config: Optional[dict] = None

class PostCreate(PostBase):
    pass

class PostUpdate(BaseModel):
    content: Optional[str] = None
    platforms: Optional[List[str]] = None
    social_account_ids: Optional[List[str]] = None
    brand_id: Optional[str] = None
    media_file_ids: Optional[List[str]] = None
    scheduled_at: Optional[datetime] = None
    status: Optional[str] = None

class Post(PostBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    brand_id: Optional[PyObjectId] = None
    status: str = "draft"
    published_at: Optional[datetime] = None
    error_message: Optional[str] = None
    publish_history: Optional[dict] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# --- Subscription Plan ---
class SubscriptionPlanBase(BaseModel):
    name: str
    display_name: str
    description: Optional[str] = None
    price_monthly: float
    price_yearly: float
    features: dict
    limits: dict
    is_active: bool = True

class SubscriptionPlanCreate(SubscriptionPlanBase):
    pass

class SubscriptionPlan(SubscriptionPlanBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    stripe_price_id_monthly: Optional[str] = None
    stripe_price_id_yearly: Optional[str] = None
    sort_order: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# --- Subscription ---
class SubscriptionBase(BaseModel):
    plan_id: str
    billing_cycle: str = "monthly"

class SubscriptionCreate(SubscriptionBase):
    pass

class Subscription(SubscriptionBase):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    owner_id: PyObjectId
    organization_id: Optional[PyObjectId] = None
    status: str = "active"
    current_period_start: datetime
    current_period_end: datetime
    cancel_at_period_end: bool = False
    canceled_at: Optional[datetime] = None
    trial_end: Optional[datetime] = None
    stripe_customer_id: Optional[str] = None
    stripe_subscription_id: Optional[str] = None
    stripe_price_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# --- Invoice ---
class Invoice(BaseModel):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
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
    created_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

# --- Usage Record ---
class UsageRecord(BaseModel):
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    owner_id: PyObjectId
    subscription_id: Optional[PyObjectId] = None
    metric: str
    quantity: int = 1
    period_start: datetime
    period_end: datetime
    created_at: datetime

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}