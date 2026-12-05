from fastapi import APIRouter, Depends, HTTPException, Request, Query
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional
from datetime import datetime

from app.api import deps
from app.crud import get_crud_plan, get_crud_sub, get_crud_usage, get_crud_user
from app.schemas import SubscriptionPlan, Subscription, Invoice, UsageRecord
from app.core.config import settings

router = APIRouter()

# Request/Response Models
from pydantic import BaseModel

class PlanResponse(BaseModel):
    id: str
    name: str
    display_name: str
    description: Optional[str]
    price_monthly: float
    price_yearly: float
    features: dict
    limits: dict
    is_active: bool

class SubscriptionResponse(BaseModel):
    id: str
    plan_id: str
    status: str
    billing_cycle: str
    current_period_start: datetime
    current_period_end: datetime
    cancel_at_period_end: bool
    canceled_at: Optional[datetime]
    trial_end: Optional[datetime]

class CheckoutRequest(BaseModel):
    plan_id: str
    billing_cycle: str = "monthly"
    success_url: str
    cancel_url: str

class PortalRequest(BaseModel):
    return_url: str

@router.get("/plans", response_model=List[PlanResponse])
async def get_plans(
    db=Depends(deps.get_db),
) -> List[PlanResponse]:
    """Get all available subscription plans."""
    crud_plan = get_crud_plan(db)
    plans = await crud_plan.get_active_plans()
    return [
        PlanResponse(
            id=str(p.id),
            name=p.name,
            display_name=p.display_name,
            description=p.description,
            price_monthly=p.price_monthly,
            price_yearly=p.price_yearly,
            features=p.features,
            limits=p.limits,
            is_active=p.is_active
        )
        for p in plans
    ]

@router.get("/subscription", response_model=Optional[SubscriptionResponse])
async def get_my_subscription(
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> Optional[SubscriptionResponse]:
    """Get current user's active subscription."""
    crud_sub = get_crud_sub(db)
    subscription = await crud_sub.get_user_subscription(str(current_user.id))
    if not subscription:
        return None
    return SubscriptionResponse(
        id=str(subscription.id),
        plan_id=str(subscription.plan_id),
        status=subscription.status,
        billing_cycle=subscription.billing_cycle,
        current_period_start=subscription.current_period_start,
        current_period_end=subscription.current_period_end,
        cancel_at_period_end=subscription.cancel_at_period_end,
        canceled_at=subscription.canceled_at,
        trial_end=subscription.trial_end
    )

@router.post("/checkout")
async def create_checkout(
    request: CheckoutRequest,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> dict:
    """Create Stripe Checkout session for subscription."""
    import stripe
    stripe.api_key = settings.STRIPE_SECRET_KEY

    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(status_code=400, detail="Stripe not configured")

    crud_plan = get_crud_plan(db)
    plan = await crud_plan.get(request.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    # Get or create Stripe customer
    crud_sub = get_crud_sub(db)
    subscription = await crud_sub.get_user_subscription(str(current_user.id))
    customer_id = subscription.stripe_customer_id if subscription else None

    if not customer_id:
        customer = stripe.Customer.create(
            email=current_user.email,
            name=current_user.full_name or "",
            metadata={"user_id": str(current_user.id)}
        )
        customer_id = customer.id

    # Get correct price ID
    price_id = plan.stripe_price_id_yearly if request.billing_cycle == "yearly" else plan.stripe_price_id_monthly
    if not price_id:
        raise HTTPException(status_code=400, detail="Price not configured for this plan")

    # Create checkout session
    session = stripe.checkout.Session.create(
        customer=customer_id,
        payment_method_types=["card"],
        line_items=[{"price": price_id, "quantity": 1}],
        mode="subscription",
        success_url=request.success_url,
        cancel_url=request.cancel_url,
        subscription_data={
            "trial_period_days": 14,
            "metadata": {"user_id": str(current_user.id)}
        }
    )

    # Update or create subscription record with customer ID
    if subscription:
        await crud_sub.update(str(subscription.id), {"stripe_customer_id": customer_id})
    else:
        crud_sub_collection = db.subscriptions
        # Will be created via webhook

    return {"checkout_url": session.url, "session_id": session.id}

@router.post("/portal")
async def create_portal(
    request: PortalRequest,
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
) -> dict:
    """Create Stripe Billing Portal session."""
    import stripe
    stripe.api_key = settings.STRIPE_SECRET_KEY

    crud_sub = get_crud_sub(db)
    subscription = await crud_sub.get_user_subscription(str(current_user.id))
    if not subscription or not subscription.stripe_customer_id:
        raise HTTPException(status_code=400, detail="No active subscription found")

    session = stripe.billing_portal.Session.create(
        customer=subscription.stripe_customer_id,
        return_url=request.return_url,
    )

    return {"portal_url": session.url}

@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    db=Depends(deps.get_db),
) -> dict:
    """Handle Stripe webhook events."""
    import stripe
    stripe.api_key = settings.STRIPE_SECRET_KEY

    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except ValueError:
        return {"error": "Invalid payload"}
    except stripe.error.SignatureVerificationError:
        return {"error": "Invalid signature"}

    # Handle subscription events
    if event["type"] == "customer.subscription.created":
        await handle_subscription_created(event["data"]["object"], db)
    elif event["type"] == "customer.subscription.updated":
        await handle_subscription_updated(event["data"]["object"], db)
    elif event["type"] == "customer.subscription.deleted":
        await handle_subscription_deleted(event["data"]["object"], db)
    elif event["type"] == "invoice.payment_succeeded":
        await handle_invoice_paid(event["data"]["object"], db)
    elif event["type"] == "invoice.payment_failed":
        await handle_invoice_failed(event["data"]["object"], db)

    return {"status": "success"}

async def handle_subscription_created(stripe_sub: dict, db):
    """Handle subscription created event."""
    crud_sub = get_crud_sub(db)
    customer_id = stripe_sub.get("customer")
    subscription_id = stripe_sub.get("id")
    price_id = stripe_sub["items"]["data"][0]["price"]["id"]
    status = stripe_sub.get("status")
    current_period_start = datetime.fromtimestamp(stripe_sub["current_period_start"])
    current_period_end = datetime.fromtimestamp(stripe_sub["current_period_end"])
    trial_end = stripe_sub.get("trial_end")

    # Find user by stripe customer ID
    # For now, we need to store user_id in metadata or lookup
    # This would be better with a customer_id -> user_id mapping

async def handle_subscription_updated(stripe_sub: dict, db):
    crud_sub = get_crud_sub(db)
    subscription_id = stripe_sub.get("id")
    status = stripe_sub.get("status")
    current_period_start = datetime.fromtimestamp(stripe_sub["current_period_start"])
    current_period_end = datetime.fromtimestamp(stripe_sub["current_period_end"])
    cancel_at_period_end = stripe_sub.get("cancel_at_period_end")

async def handle_subscription_deleted(stripe_sub: dict, db):
    crud_sub = get_crud_sub(db)

async def handle_invoice_paid(stripe_invoice: dict, db):
    pass

async def handle_invoice_failed(stripe_invoice: dict, db):
    pass

@router.get("/usage")
async def get_usage(
    db=Depends(deps.get_db),
    current_user=Depends(deps.get_current_active_user),
    metric: Optional[str] = None,
) -> dict:
    """Get current usage for the billing period."""
    crud_usage = get_crud_usage(db)
    now = datetime.utcnow()
    period_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    if metric:
        usage = await crud_usage.get_usage(str(current_user.id), metric)
        return {"period_start": period_start.isoformat(), "metric": metric, "usage": usage}

    return {"period_start": period_start.isoformat(), "usage": {}}

from typing import Optional