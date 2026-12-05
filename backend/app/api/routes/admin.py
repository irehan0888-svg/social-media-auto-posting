from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime, timedelta

from app.api import deps
from app.models.models import User
from app.models.billing import SubscriptionPlan, Subscription, Invoice
from app.models.publishing import Post
from app.models.social import SocialAccount

router = APIRouter()

# Admin-only dependency
def get_superuser(current_user: User = Depends(deps.get_current_active_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Superuser access required")
    return current_user

@router.get("/stats")
def get_admin_stats(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
) -> dict:
    """Get platform-wide statistics."""
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    total_orgs = db.query(SubscriptionPlan).count()  # Placeholder
    total_subscriptions = db.query(Subscription).filter(Subscription.status == "active").count()
    total_posts = db.query(Post).count()
    published_posts = db.query(Post).filter(Post.status == "published").count()
    scheduled_posts = db.query(Post).filter(Post.status == "scheduled").count()
    connected_accounts = db.query(SocialAccount).filter(SocialAccount.is_active == True).count()

    # Revenue calculation (simplified)
    active_subs = db.query(Subscription).filter(Subscription.status == "active").all()
    mrr = sum(
        float(sub.plan.price_monthly) if sub.billing_cycle == "monthly" else float(sub.plan.price_yearly) / 12
        for sub in active_subs if sub.plan
    )

    return {
        "users": {
            "total": total_users,
            "active": active_users,
        },
        "subscriptions": {
            "total_active": total_subscriptions,
            "mrr": round(mrr, 2),
        },
        "posts": {
            "total": total_posts,
            "published": published_posts,
            "scheduled": scheduled_posts,
        },
        "social_accounts": connected_accounts,
    }

@router.get("/users")
def get_all_users(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
    page: int = 1,
    per_page: int = 20,
    search: Optional[str] = None,
) -> dict:
    """Get all users with pagination."""
    query = db.query(User)

    if search:
        query = query.filter(
            User.email.ilike(f"%{search}%") |
            User.full_name.ilike(f"%{search}%")
        )

    total = query.count()
    users = query.order_by(User.created_at.desc()).offset((page - 1) * per_page).limit(per_page).all()

    return {
        "users": [
            {
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "is_active": u.is_active,
                "is_verified": u.is_verified,
                "is_superuser": u.is_superuser,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in users
        ],
        "total": total,
        "page": page,
        "per_page": per_page,
    }

@router.put("/users/{user_id}")
def update_user(
    user_id: int,
    data: dict,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
) -> dict:
    """Update user (activate/deactivate, etc.)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if "is_active" in data:
        user.is_active = data["is_active"]
    if "is_superuser" in data:
        user.is_superuser = data["is_superuser"]

    db.commit()
    db.refresh(user)
    return {"message": "User updated", "user": {"id": user.id, "is_active": user.is_active, "is_superuser": user.is_superuser}}

@router.get("/subscriptions")
def get_all_subscriptions(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
    page: int = 1,
    per_page: int = 20,
    status: Optional[str] = None,
) -> dict:
    """Get all subscriptions."""
    query = db.query(Subscription).join(User).join(SubscriptionPlan)

    if status:
        query = query.filter(Subscription.status == status)

    total = query.count()
    subs = query.order_by(Subscription.created_at.desc()).offset((page - 1) * per_page).limit(per_page).all()

    return {
        "subscriptions": [
            {
                "id": s.id,
                "user_email": s.owner.email,
                "user_name": s.owner.full_name,
                "plan": s.plan.display_name,
                "status": s.status,
                "billing_cycle": s.billing_cycle,
                "current_period_end": s.current_period_end.isoformat() if s.current_period_end else None,
                "cancel_at_period_end": s.cancel_at_period_end,
            }
            for s in subs
        ],
        "total": total,
        "page": page,
        "per_page": per_page,
    }

@router.get("/plans")
def get_all_plans(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
) -> dict:
    """Get all plans (including inactive)."""
    plans = db.query(SubscriptionPlan).order_by(SubscriptionPlan.sort_order).all()

    return {
        "plans": [
            {
                "id": p.id,
                "name": p.name,
                "display_name": p.display_name,
                "price_monthly": float(p.price_monthly),
                "price_yearly": float(p.price_yearly),
                "is_active": p.is_active,
                "limits": p.limits,
            }
            for p in plans
        ]
    }

@router.post("/plans")
def create_plan(
    data: dict,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
) -> dict:
    """Create a new subscription plan."""
    plan = SubscriptionPlan(**data)
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return {"message": "Plan created", "plan_id": plan.id}

@router.put("/plans/{plan_id}")
def update_plan(
    plan_id: int,
    data: dict,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
) -> dict:
    """Update a subscription plan."""
    plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    for key, value in data.items():
        setattr(plan, key, value)

    db.commit()
    db.refresh(plan)
    return {"message": "Plan updated"}

@router.get("/posts")
def get_all_posts(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
    page: int = 1,
    per_page: int = 20,
    status: Optional[str] = None,
) -> dict:
    """Get all posts across all users."""
    query = db.query(Post).join(User)

    if status:
        query = query.filter(Post.status == status)

    total = query.count()
    posts = query.order_by(Post.created_at.desc()).offset((page - 1) * per_page).limit(per_page).all()

    return {
        "posts": [
            {
                "id": p.id,
                "user_email": p.owner.email,
                "content": p.content[:100] + "..." if len(p.content) > 100 else p.content,
                "status": p.status,
                "platforms": p.platforms,
                "scheduled_at": p.scheduled_at.isoformat() if p.scheduled_at else None,
            }
            for p in posts
        ],
        "total": total,
        "page": page,
        "per_page": per_page,
    }

@router.get("/social-accounts")
def get_all_social_accounts(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
) -> dict:
    """Get all connected social accounts."""
    accounts = db.query(SocialAccount).join(User).filter(SocialAccount.is_active == True).all()

    return {
        "accounts": [
            {
                "id": a.id,
                "user_email": a.owner.email,
                "platform": a.platform,
                "account_name": a.account_name,
                "account_username": a.account_username,
            }
            for a in accounts
        ]
    }

@router.get("/revenue")
def get_revenue_analytics(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(get_superuser),
    days: int = 30,
) -> dict:
    """Get revenue analytics."""
    from datetime import datetime, timedelta

    start_date = datetime.utcnow() - timedelta(days=days)

    invoices = db.query(Invoice).filter(
        Invoice.status == "paid",
        Invoice.paid_at >= start_date
    ).all()

    total_revenue = sum(float(i.amount) for i in invoices)
    invoice_count = len(invoices)

    # Group by day
    daily = {}
    for inv in invoices:
        if inv.paid_at:
            day = inv.paid_at.date().isoformat()
            if day not in daily:
                daily[day] = 0
            daily[day] += float(inv.amount)

    return {
        "total_revenue": total_revenue,
        "invoice_count": invoice_count,
        "daily_revenue": [{"date": k, "amount": v} for k, v in sorted(daily.items())],
    }