from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
import uuid

from app.api import deps
from app.models.models import User
from app.models.social import SocialAccount
from app.services.social_auth_service import (
    OAUTH_CONFIG,
    generate_auth_url,
    exchange_code_for_token,
    fetch_user_profile,
    get_client_credentials,
)

router = APIRouter()

class SocialAccountResponse(BaseModel):
    id: int
    platform: str
    platform_account_id: str
    account_name: str
    account_username: Optional[str] = None
    profile_picture_url: Optional[str] = None
    is_active: bool
    created_at: str

    class Config:
        from_attributes = True

class CallbackRequest(BaseModel):
    code: str
    redirect_uri: str
    brand_id: Optional[int] = None

@router.get("/platforms")
def get_supported_platforms(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Get list of supported platforms and their configuration status."""
    connected_accounts = db.query(SocialAccount).filter(
        SocialAccount.owner_id == current_user.id,
        SocialAccount.is_active == True
    ).all()

    connected_platforms = {acc.platform for acc in connected_accounts}

    result = []
    for platform in ["facebook", "instagram", "linkedin", "twitter", "pinterest", "youtube"]:
        client_id, _ = get_client_credentials(platform)
        result.append({
            "id": platform,
            "name": platform.capitalize() if platform != "twitter" else "X (Twitter)",
            "is_configured": bool(client_id),
            "is_connected": platform in connected_platforms,
            "connected_count": sum(1 for acc in connected_accounts if acc.platform == platform),
        })

    return {"platforms": result}

@router.get("/connect/{platform}")
def connect_platform(
    platform: str,
    redirect_uri: str = Query(...),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Generate OAuth connect URL for a given platform."""
    try:
        state = f"{current_user.id}:{uuid.uuid4().hex}"
        auth_url = generate_auth_url(platform, redirect_uri, state)
        return {"auth_url": auth_url, "state": state}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/callback/{platform}")
async def oauth_callback(
    platform: str,
    body: CallbackRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Process OAuth authorization code and connect account."""
    # 1. Exchange code for tokens
    token_response = await exchange_code_for_token(platform, body.code, body.redirect_uri)

    if "error" in token_response:
        raise HTTPException(
            status_code=400,
            detail=token_response["error"]
        )

    access_token = token_response.get("access_token")
    refresh_token = token_response.get("refresh_token")

    # 2. Fetch user profile from social platform
    profile = await fetch_user_profile(platform, access_token)

    # Fallback/mock values if profile structure differs by platform
    account_id = str(profile.get("id", uuid.uuid4().hex[:8]))
    account_name = profile.get("name", profile.get("username", f"{platform.capitalize()} Account"))
    account_username = profile.get("username", None)
    profile_pic = profile.get("profile_picture_url", profile.get("picture", {}).get("data", {}).get("url"))

    # 3. Save or update social account in DB
    existing_account = db.query(SocialAccount).filter(
        SocialAccount.owner_id == current_user.id,
        SocialAccount.platform == platform,
        SocialAccount.platform_account_id == account_id
    ).first()

    if existing_account:
        existing_account.access_token = access_token
        existing_account.refresh_token = refresh_token
        existing_account.account_name = account_name
        existing_account.profile_picture_url = profile_pic
        existing_account.is_active = True
        existing_account.brand_id = body.brand_id
        db.commit()
        db.refresh(existing_account)
        saved_acc = existing_account
    else:
        new_account = SocialAccount(
            owner_id=current_user.id,
            platform=platform,
            platform_account_id=account_id,
            account_name=account_name,
            account_username=account_username,
            profile_picture_url=profile_pic,
            access_token=access_token,
            refresh_token=refresh_token,
            brand_id=body.brand_id,
        )
        db.add(new_account)
        db.commit()
        db.refresh(new_account)
        saved_acc = new_account

    return {
        "status": "success",
        "message": f"Successfully connected {platform.capitalize()} account ({account_name})",
        "account": {
            "id": saved_acc.id,
            "platform": saved_acc.platform,
            "account_name": saved_acc.account_name,
        }
    }

@router.get("/accounts")
def get_connected_accounts(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Get all connected social media accounts for the current user."""
    accounts = db.query(SocialAccount).filter(
        SocialAccount.owner_id == current_user.id,
        SocialAccount.is_active == True
    ).all()

    return {
        "accounts": [
            {
                "id": acc.id,
                "platform": acc.platform,
                "platform_account_id": acc.platform_account_id,
                "account_name": acc.account_name,
                "account_username": acc.account_username,
                "profile_picture_url": acc.profile_picture_url,
                "brand_id": acc.brand_id,
                "created_at": acc.created_at.isoformat() if acc.created_at else None,
            }
            for acc in accounts
        ]
    }

@router.delete("/accounts/{account_id}")
def disconnect_account(
    account_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Disconnect a social media account."""
    account = db.query(SocialAccount).filter(
        SocialAccount.id == account_id,
        SocialAccount.owner_id == current_user.id
    ).first()

    if not account:
        raise HTTPException(status_code=404, detail="Account not found")

    account.is_active = False
    db.commit()
    return {"message": "Account disconnected successfully"}
