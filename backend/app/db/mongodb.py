from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings
from typing import Optional

class MongoDB:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None

mongodb = MongoDB()

async def connect_to_mongo():
    """Create database connection."""
    mongodb.client = AsyncIOMotorClient(settings.MONGODB_URI)
    mongodb.db = mongodb.client[settings.MONGODB_DB]

    # Create indexes
    await create_indexes()

async def close_mongo_connection():
    """Close database connection."""
    if mongodb.client:
        mongodb.client.close()

async def get_database() -> AsyncIOMotorDatabase:
    """Get database instance."""
    return mongodb.db

async def create_indexes():
    """Create database indexes for performance."""
    db = mongodb.db

    # Users indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("is_active")

    # Organizations
    await db.organizations.create_index("slug", unique=True)

    # Memberships
    await db.memberships.create_index([("user_id", 1), ("organization_id", 1)], unique=True)

    # Brands
    await db.brands.create_index("owner_id")
    await db.brands.create_index("organization_id")

    # Social Accounts
    await db.social_accounts.create_index([("owner_id", 1), ("platform", 1)])
    await db.social_accounts.create_index([("platform_account_id", 1), ("platform", 1)], unique=True)

    # Posts
    await db.posts.create_index("owner_id")
    await db.posts.create_index("status")
    await db.posts.create_index("scheduled_at")
    await db.posts.create_index([("owner_id", 1), ("status", 1)])

    # Automation Workflows
    await db.automation_workflows.create_index("owner_id")
    await db.automation_workflows.create_index("is_active")
    await db.automation_workflows.create_index("next_run_at")

    # Subscriptions
    await db.subscriptions.create_index("owner_id")
    await db.subscriptions.create_index("status")
    await db.subscriptions.create_index("stripe_customer_id")

    # Invoices
    await db.invoices.create_index("owner_id")
    await db.invoices.create_index("subscription_id")

    # Usage Records
    await db.usage_records.create_index([("owner_id", 1), ("metric", 1), ("period_start", 1)])

    # Media Files
    await db.media_files.create_index("owner_id")
    await db.media_files.create_index("organization_id")

    # Generated Images
    await db.generated_images.create_index("owner_id")

    # Design Templates
    await db.design_templates.create_index("owner_id")
    await db.design_templates.create_index("organization_id")

def get_db():
    """Dependency for FastAPI."""
    return mongodb.db