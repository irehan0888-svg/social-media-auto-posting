from fastapi import APIRouter
from app.api.routes import auth, brands, users, posts, billing

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(brands.router, prefix="/brands", tags=["brands"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(posts.router, prefix="/posts", tags=["posts"])
api_router.include_router(billing.router, prefix="/billing", tags=["billing"])
# TODO: Add social, ai_content, creative, automation, admin routes