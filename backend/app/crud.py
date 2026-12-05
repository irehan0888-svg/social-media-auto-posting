from typing import Optional, List, Any
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from app.core.security import get_password_hash, verify_password
from app.models.models import (
    User, UserCreate, UserUpdate,
    Organization, OrganizationCreate, OrganizationUpdate,
    Brand, BrandCreate, BrandUpdate,
    SocialAccount, SocialAccountCreate,
    Post, PostCreate, PostUpdate,
    SubscriptionPlan, Subscription,
    Invoice, UsageRecord,
)
from app.schemas import TokenPayload

# ==================== USER CRUD ====================
class CRUDUser:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.users

    async def get(self, id: str) -> Optional[User]:
        doc = await self.collection.find_one({"_id": ObjectId(id)})
        return User(**doc) if doc else None

    async def get_by_email(self, email: str) -> Optional[User]:
        doc = await self.collection.find_one({"email": email})
        return User(**doc) if doc else None

    async def create(self, obj_in: UserCreate) -> User:
        db_obj = User(
            email=obj_in.email,
            hashed_password=get_password_hash(obj_in.password),
            full_name=obj_in.full_name,
        )
        result = await self.collection.insert_one(db_obj.model_dump(by_alias=True, exclude={"id"}))
        db_obj.id = result.inserted_id
        return db_obj

    async def update(self, id: str, obj_in: UserUpdate) -> Optional[User]:
        update_data = obj_in.model_dump(exclude_unset=True)
        if "password" in update_data:
            update_data["hashed_password"] = get_password_hash(update_data.pop("password"))
        update_data["updated_at"] = datetime.utcnow()

        await self.collection.update_one(
            {"_id": ObjectId(id)},
            {"$set": update_data}
        )
        return await self.get(id)

    async def authenticate(self, email: str, password: str) -> Optional[User]:
        user = await self.get_by_email(email)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        return user

    async def delete(self, id: str) -> bool:
        result = await self.collection.delete_one({"_id": ObjectId(id)})
        return result.deleted_count > 0

# ==================== ORGANIZATION CRUD ====================
class CRUDOrganization:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.organizations

    async def get(self, id: str) -> Optional[Organization]:
        doc = await self.collection.find_one({"_id": ObjectId(id)})
        return Organization(**doc) if doc else None

    async def get_by_slug(self, slug: str) -> Optional[Organization]:
        doc = await self.collection.find_one({"slug": slug})
        return Organization(**doc) if doc else None

    async def create(self, obj_in: OrganizationCreate, owner_id: str) -> Organization:
        db_obj = Organization(**obj_in.model_dump(), owner_id=ObjectId(owner_id))
        result = await self.collection.insert_one(db_obj.model_dump(by_alias=True, exclude={"id"}))
        db_obj.id = result.inserted_id
        return db_obj

    async def get_user_orgs(self, user_id: str) -> List[Organization]:
        cursor = self.collection.find({"owner_id": ObjectId(user_id)})
        orgs = []
        async for doc in cursor:
            orgs.append(Organization(**doc))
        return orgs

# ==================== BRAND CRUD ====================
class CRUDBrand:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.brands

    async def get(self, id: str) -> Optional[Brand]:
        doc = await self.collection.find_one({"_id": ObjectId(id)})
        return Brand(**doc) if doc else None

    async def get_multi_by_owner(self, owner_id: str, skip: int = 0, limit: int = 100) -> List[Brand]:
        cursor = self.collection.find({"owner_id": ObjectId(owner_id)}).skip(skip).limit(limit)
        brands = []
        async for doc in cursor:
            brands.append(Brand(**doc))
        return brands

    async def create(self, obj_in: BrandCreate, owner_id: str) -> Brand:
        db_obj = Brand(**obj_in.model_dump(), owner_id=ObjectId(owner_id))
        result = await self.collection.insert_one(db_obj.model_dump(by_alias=True, exclude={"id"}))
        db_obj.id = result.inserted_id
        return db_obj

    async def update(self, id: str, obj_in: BrandUpdate) -> Optional[Brand]:
        update_data = obj_in.model_dump(exclude_unset=True)
        update_data["updated_at"] = datetime.utcnow()
        await self.collection.update_one(
            {"_id": ObjectId(id)},
            {"$set": update_data}
        )
        return await self.get(id)

    async def delete(self, id: str) -> bool:
        result = await self.collection.delete_one({"_id": ObjectId(id)})
        return result.deleted_count > 0

# ==================== SOCIAL ACCOUNT CRUD ====================
class CRUDSocialAccount:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.social_accounts

    async def get(self, id: str) -> Optional[SocialAccount]:
        doc = await self.collection.find_one({"_id": ObjectId(id)})
        return SocialAccount(**doc) if doc else None

    async def get_by_platform_account(self, platform: str, platform_account_id: str) -> Optional[SocialAccount]:
        doc = await self.collection.find_one({"platform": platform, "platform_account_id": platform_account_id})
        return SocialAccount(**doc) if doc else None

    async def get_multi_by_owner(self, owner_id: str, active_only: bool = True) -> List[SocialAccount]:
        query = {"owner_id": ObjectId(owner_id)}
        if active_only:
            query["is_active"] = True
        cursor = self.collection.find(query)
        accounts = []
        async for doc in cursor:
            accounts.append(SocialAccount(**doc))
        return accounts

    async def create(self, obj_in: SocialAccountCreate, owner_id: str) -> SocialAccount:
        db_obj = SocialAccount(
            **obj_in.model_dump(),
            owner_id=ObjectId(owner_id),
            social_account_ids=[ObjectId(sid) for sid in obj_in.social_account_ids] if obj_in.social_account_ids else []
        )
        result = await self.collection.insert_one(db_obj.model_dump(by_alias=True, exclude={"id"}))
        db_obj.id = result.inserted_id
        return db_obj

    async def update(self, id: str, update_data: dict) -> Optional[SocialAccount]:
        update_data["updated_at"] = datetime.utcnow()
        await self.collection.update_one(
            {"_id": ObjectId(id)},
            {"$set": update_data}
        )
        return await self.get(id)

    async def deactivate(self, id: str) -> bool:
        result = await self.collection.update_one(
            {"_id": ObjectId(id)},
            {"$set": {"is_active": False, "updated_at": datetime.utcnow()}}
        )
        return result.modified_count > 0

# ==================== POST CRUD ====================
class CRUDPost:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.posts

    async def get(self, id: str) -> Optional[Post]:
        doc = await self.collection.find_one({"_id": ObjectId(id)})
        return Post(**doc) if doc else None

    async def get_multi_by_owner(
        self, owner_id: str, status: Optional[str] = None,
        skip: int = 0, limit: int = 100
    ) -> List[Post]:
        query = {"owner_id": ObjectId(owner_id)}
        if status:
            query["status"] = status
        cursor = self.collection.find(query).sort("created_at", -1).skip(skip).limit(limit)
        posts = []
        async for doc in cursor:
            posts.append(Post(**doc))
        return posts

    async def get_scheduled_posts(self, before: datetime) -> List[Post]:
        cursor = self.collection.find({
            "status": "scheduled",
            "scheduled_at": {"$lte": before}
        })
        posts = []
        async for doc in cursor:
            posts.append(Post(**doc))
        return posts

    async def create(self, obj_in: PostCreate, owner_id: str) -> Post:
        db_obj = Post(
            **obj_in.model_dump(),
            owner_id=ObjectId(owner_id),
            social_account_ids=[ObjectId(sid) for sid in obj_in.social_account_ids],
            status="scheduled" if obj_in.scheduled_at else "draft"
        )
        result = await self.collection.insert_one(db_obj.model_dump(by_alias=True, exclude={"id"}))
        db_obj.id = result.inserted_id
        return db_obj

    async def update(self, id: str, obj_in: PostUpdate) -> Optional[Post]:
        update_data = obj_in.model_dump(exclude_unset=True)
        if "social_account_ids" in update_data:
            update_data["social_account_ids"] = [ObjectId(sid) for sid in update_data["social_account_ids"]]
        update_data["updated_at"] = datetime.utcnow()

        await self.collection.update_one(
            {"_id": ObjectId(id)},
            {"$set": update_data}
        )
        return await self.get(id)

    async def update_status(self, id: str, status: str, error: str = None, history: dict = None) -> bool:
        update = {"status": status, "updated_at": datetime.utcnow()}
        if status == "published":
            update["published_at"] = datetime.utcnow()
        if error:
            update["error_message"] = error
        if history:
            update["publish_history"] = history

        result = await self.collection.update_one(
            {"_id": ObjectId(id)},
            {"$set": update}
        )
        return result.modified_count > 0

    async def delete(self, id: str) -> bool:
        result = await self.collection.delete_one({"_id": ObjectId(id)})
        return result.deleted_count > 0

# ==================== SUBSCRIPTION PLAN CRUD ====================
class CRUDSubscriptionPlan:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.subscription_plans

    async def get(self, id: str) -> Optional[SubscriptionPlan]:
        doc = await self.collection.find_one({"_id": ObjectId(id)})
        return SubscriptionPlan(**doc) if doc else None

    async def get_by_name(self, name: str) -> Optional[SubscriptionPlan]:
        doc = await self.collection.find_one({"name": name})
        return SubscriptionPlan(**doc) if doc else None

    async def get_active_plans(self) -> List[SubscriptionPlan]:
        cursor = self.collection.find({"is_active": True}).sort("sort_order", 1)
        plans = []
        async for doc in cursor:
            plans.append(SubscriptionPlan(**doc))
        return plans

    async def create(self, obj_in: dict) -> SubscriptionPlan:
        db_obj = SubscriptionPlan(**obj_in)
        result = await self.collection.insert_one(db_obj.model_dump(by_alias=True, exclude={"id"}))
        db_obj.id = result.inserted_id
        return db_obj

# ==================== SUBSCRIPTION CRUD ====================
class CRUDSubscription:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.subscriptions

    async def get(self, id: str) -> Optional[Subscription]:
        doc = await self.collection.find_one({"_id": ObjectId(id)})
        return Subscription(**doc) if doc else None

    async def get_user_subscription(self, user_id: str) -> Optional[Subscription]:
        doc = await self.collection.find_one({
            "owner_id": ObjectId(user_id),
            "status": {"$in": ["active", "trialing", "past_due"]}
        })
        return Subscription(**doc) if doc else None

    async def create(self, obj_in: dict) -> Subscription:
        db_obj = Subscription(**obj_in)
        result = await self.collection.insert_one(db_obj.model_dump(by_alias=True, exclude={"id"}))
        db_obj.id = result.inserted_id
        return db_obj

    async def update(self, id: str, update_data: dict) -> Optional[Subscription]:
        update_data["updated_at"] = datetime.utcnow()
        await self.collection.update_one(
            {"_id": ObjectId(id)},
            {"$set": update_data}
        )
        return await self.get(id)

# ==================== USAGE RECORD CRUD ====================
class CRUDUsageRecord:
    def __init__(self, db: AsyncIOMotorDatabase):
        self.collection = db.usage_records

    async def track_usage(self, user_id: str, metric: str, quantity: int = 1):
        now = datetime.utcnow()
        period_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if period_start.month == 12:
            period_end = period_start.replace(year=period_start.year + 1, month=1)
        else:
            period_end = period_start.replace(month=period_start.month + 1)

        await self.collection.update_one(
            {
                "owner_id": ObjectId(user_id),
                "metric": metric,
                "period_start": period_start
            },
            {
                "$inc": {"quantity": quantity},
                "$setOnInsert": {
                    "owner_id": ObjectId(user_id),
                    "metric": metric,
                    "period_start": period_start,
                    "period_end": period_end,
                    "created_at": now
                }
            },
            upsert=True
        )

    async def get_usage(self, user_id: str, metric: str) -> int:
        now = datetime.utcnow()
        period_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        doc = await self.collection.find_one({
            "owner_id": ObjectId(user_id),
            "metric": metric,
            "period_start": period_start
        })
        return doc.get("quantity", 0) if doc else 0

# Factory functions
def get_crud_user(db: AsyncIOMotorDatabase) -> CRUDUser:
    return CRUDUser(db)

def get_crud_brand(db: AsyncIOMotorDatabase) -> CRUDBrand:
    return CRUDBrand(db)

def get_crud_org(db: AsyncIOMotorDatabase) -> CRUDOrganization:
    return CRUDOrganization(db)

def get_crud_social(db: AsyncIOMotorDatabase) -> CRUDSocialAccount:
    return CRUDSocialAccount(db)

def get_crud_post(db: AsyncIOMotorDatabase) -> CRUDPost:
    return CRUDPost(db)

def get_crud_plan(db: AsyncIOMotorDatabase) -> CRUDSubscriptionPlan:
    return CRUDSubscriptionPlan(db)

def get_crud_sub(db: AsyncIOMotorDatabase) -> CRUDSubscription:
    return CRUDSubscription(db)

def get_crud_usage(db: AsyncIOMotorDatabase) -> CRUDUsageRecord:
    return CRUDUsageRecord(db)