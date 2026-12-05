from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List

from app.api import deps
from app.crud import get_crud_brand
from app.schemas import Brand, BrandCreate, BrandUpdate

router = APIRouter()

@router.get("/", response_model=List[Brand])
async def read_brands(
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> List[Brand]:
    """
    Retrieve brands.
    """
    crud_brand = get_crud_brand(db)
    brands = await crud_brand.get_multi_by_owner(str(current_user.id))
    return brands

@router.post("/", response_model=Brand)
async def create_brand(
    *,
    db=Depends(deps.get_db),
    brand_in: BrandCreate,
    current_user=Depends(deps.get_current_active_user),
) -> Brand:
    """
    Create new brand.
    """
    crud_brand = get_crud_brand(db)
    brand = await crud_brand.create(obj_in=brand_in, owner_id=str(current_user.id))
    return brand

@router.get("/{brand_id}", response_model=Brand)
async def read_brand(
    brand_id: str,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> Brand:
    """
    Get brand by ID.
    """
    crud_brand = get_crud_brand(db)
    brand = await crud_brand.get(brand_id)
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    if str(brand.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    return brand

@router.put("/{brand_id}", response_model=Brand)
async def update_brand(
    brand_id: str,
    brand_in: BrandUpdate,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> Brand:
    """
    Update a brand.
    """
    crud_brand = get_crud_brand(db)
    brand = await crud_brand.get(brand_id)
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    if str(brand.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    brand = await crud_brand.update(brand_id, brand_in)
    return brand

@router.delete("/{brand_id}")
async def delete_brand(
    brand_id: str,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> dict:
    """
    Delete a brand.
    """
    crud_brand = get_crud_brand(db)
    brand = await crud_brand.get(brand_id)
    if not brand:
        raise HTTPException(status_code=404, detail="Brand not found")
    if str(brand.owner_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    await crud_brand.delete(brand_id)
    return {"message": "Brand deleted successfully"}