from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Any

from app.api import deps
from app.crud import get_crud_user
from app.schemas import User, UserUpdate

router = APIRouter()

@router.get("/me", response_model=User)
async def read_user_me(
    current_user=Depends(deps.get_current_active_user),
) -> Any:
    """
    Get current user.
    """
    return current_user

@router.put("/me", response_model=User)
async def update_user_me(
    *,
    db=Depends(deps.get_db),
    user_in: UserUpdate,
    current_user=Depends(deps.get_current_active_user),
) -> Any:
    """
    Update current user.
    """
    crud_user = get_crud_user(db)
    user = await crud_user.update(str(current_user.id), user_in)
    return user