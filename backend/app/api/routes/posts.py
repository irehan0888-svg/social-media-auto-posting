from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

from app.api import deps
from app.crud import get_crud_post
from app.schemas import Post, PostCreate, PostUpdate

router = APIRouter()

@router.post("/", response_model=Post)
async def create_post(
    *,
    db=Depends(deps.get_db),
    post_in: PostCreate,
    current_user=Depends(deps.get_current_active_user),
) -> Post:
    """
    Create a new social media post (draft or scheduled).
    """
    crud_post = get_crud_post(db)
    post = await crud_post.create(obj_in=post_in, owner_id=str(current_user.id))
    return post

@router.get("/", response_model=List[Post])
async def get_posts(
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
) -> List[Post]:
    """
    Retrieve posts with optional filtering.
    """
    crud_post = get_crud_post(db)
    posts = await crud_post.get_multi_by_owner(
        owner_id=str(current_user.id),
        status=status,
        skip=skip,
        limit=limit
    )
    return posts

@router.get("/{post_id}", response_model=Post)
async def get_post(
    post_id: str,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> Post:
    """
    Get post details.
    """
    crud_post = get_crud_post(db)
    post = await crud_post.get(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if str(post.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    return post

@router.put("/{post_id}", response_model=Post)
async def update_post(
    post_id: str,
    post_in: PostUpdate,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> Post:
    """
    Update a post.
    """
    crud_post = get_crud_post(db)
    post = await crud_post.get(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if str(post.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    post = await crud_post.update(post_id, post_in)
    return post

@router.delete("/{post_id}")
async def delete_post(
    post_id: str,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> dict:
    """
    Delete a post.
    """
    crud_post = get_crud_post(db)
    post = await crud_post.get(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if str(post.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    if post.status == "published":
        raise HTTPException(status_code=400, detail="Cannot delete a published post")
    await crud_post.delete(post_id)
    return {"message": "Post deleted successfully"}

@router.post("/{post_id}/publish")
async def publish_post_now(
    post_id: str,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> dict:
    """
    Trigger immediate publishing of a post.
    Note: In serverless, this would queue to a job service (Upstash, etc.)
    """
    crud_post = get_crud_post(db)
    post = await crud_post.get(post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if str(post.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")

    # Update status to publishing
    await crud_post.update_status(post_id, "publishing")

    # TODO: In production, queue to Upstash Redis / QStash / Vercel Cron
    # For now, return that it's queued
    return {"message": "Publishing queued", "post_id": post_id}