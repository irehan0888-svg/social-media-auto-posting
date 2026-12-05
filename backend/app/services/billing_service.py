import stripe
from typing import Dict, Any, Optional, List
from datetime import datetime, timedelta
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.billing import SubscriptionPlan, Subscription, Invoice, UsageRecord

# Initialize Stripe
stripe.api_key = getattr(settings, "STRIPE_SECRET_KEY", "")

# Default plans configuration
DEFAULT_PLANS = [
    {
        "name": "starter",
        "display_name": "Starter",
        "description": "Perfect for individuals and small businesses",
        "price_monthly": 9.00,
        "price_yearly": 90.00,  # 2 months free
        "features": {
            "ai_generations": 1000,
            "image_generations": 50,
            "social_accounts": 5,
            "scheduled_posts": 100,
            "team_members": 1,
            "brands": 3,
            "automation_workflows": 5,
            "analytics_retention_days": 30,
            "media_storage_gb": 1,
        },
        "limits": {
            "ai_generations_per_month": 1000,
            "image_generations_per_month": 50,
            "social_accounts": 5,
            "scheduled_posts": 100,
            "team_members": 1,
            "brands": 3,
            "automation_workflows": 5,
        },
    },
    {
        "name": "professional",
        "display_name": "Professional",
        "description": "For growing businesses and marketers",
        "price_monthly": 19.00,
        "price_yearly": 190.00,
        "features": {
            "ai_generations": 5000,
            "image_generations": 200,
            "social_accounts": 20,
            "scheduled_posts": 500,
            "team_members": 5,
            "brands": 10,
            "automation_workflows": 25,
            "analytics_retention_days": 90,
            "media_storage_gb": 5,
        },
        "limits": {
            "ai_generations_per_month": 5000,
            "image_generations_per_month": 200,
            "social_accounts": 20,
            "scheduled_posts": 500,
            "team_members": 5,
            "brands": 10,
            "automation_workflows": 25,
        },
    },
    {
        "name": "agency",
        "display_name": "Agency",
        "description": "For agencies managing multiple clients",
        "price_monthly": 49.00,
        "price_yearly": 490.00,
        "features": {
            "ai_generations": 20000,
            "image_generations": 1000,
            "social_accounts": 100,
            "scheduled_posts": 5000,
            "team_members": 20,
            "brands": 50,
            "automation_workflows": 100,
            "analytics_retention_days": 365,
            "media_storage_gb": 20,
        },
        "limits": {
            "ai_generations_per_month": 20000,
            "image_generations_per_month": 1000,
            "social_accounts": 100,
            "scheduled_posts": 5000,
            "team_members": 20,
            "brands": 50,
            "automation_workflows": 100,
        },
    },
]

async def initialize_plans(db: Session) -> List[SubscriptionPlan]:
    """Create default subscription plans if they don't exist."""
    created = []
    for i, plan_data in enumerate(DEFAULT_PLANS):
        existing = db.query(SubscriptionPlan).filter(SubscriptionPlan.name == plan_data["name"]).first()
        if not existing:
            plan = SubscriptionPlan(
                **plan_data,
                sort_order=i,
            )
            db.add(plan)
            created.append(plan)

    if created:
        db.commit()
        for p in created:
            db.refresh(p)
    return created

async def get_user_subscription(db: Session, user_id: int) -> Optional[Subscription]:
    """Get active subscription for a user."""
    return db.query(Subscription).filter(
        Subscription.owner_id == user_id,
        Subscription.status.in_(["active", "trialing", "past_due"])
    ).first()

async def create_stripe_customer(email: str, name: str, metadata: dict = None) -> stripe.Customer:
    """Create a Stripe customer."""
    if not stripe.api_key:
        raise ValueError("Stripe secret key not configured")

    customer = stripe.Customer.create(
        email=email,
        name=name,
        metadata=metadata or {},
    )
    return customer

async def create_subscription_checkout(
    customer_id: str,
    price_id: str,
    success_url: str,
    cancel_url: str,
    trial_days: int = 14,
) -> stripe.checkout.Session:
    """Create a Stripe Checkout session for subscription."""
    if not stripe.api_key:
        raise ValueError("Stripe secret key not configured")

    session = stripe.checkout.Session.create(
        customer=customer_id,
        payment_method_types=["card"],
        line_items=[{"price": price_id, "quantity": 1}],
        mode="subscription",
        success_url=success_url,
        cancel_url=cancel_url,
        subscription_data={
            "trial_period_days": trial_days,
        },
    )
    return session

async def create_billing_portal_session(customer_id: str, return_url: str) -> stripe.billing_portal.Session:
    """Create a Stripe Billing Portal session."""
    if not stripe.api_key:
        raise ValueError("Stripe secret key not configured")

    session = stripe.billing_portal.Session.create(
        customer=customer_id,
        return_url=return_url,
    )
    return session

async def handle_stripe_webhook(payload: bytes, sig_header: str, db: Session) -> Dict[str, Any]:
    """Handle Stripe webhook events."""
    webhook_secret = getattr(settings, "STRIPE_WEBHOOK_SECRET", "")

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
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

async def handle_subscription_created(stripe_sub: dict, db: Session):
    """Handle subscription created event."""
    customer_id = stripe_sub.get("customer")
    subscription_id = stripe_sub.get("id")
    price_id = stripe_sub["items"]["data"][0]["price"]["id"]
    status = stripe_sub.get("status")
    current_period_start = datetime.fromtimestamp(stripe_sub["current_period_start"])
    current_period_end = datetime.fromtimestamp(stripe_sub["current_period_end"])
    trial_end = stripe_sub.get("trial_end")

    # Find user by stripe customer ID
    subscription = db.query(Subscription).filter(
        Subscription.stripe_customer_id == customer_id
    ).first()

    if subscription:
        subscription.stripe_subscription_id = subscription_id
        subscription.stripe_price_id = price_id
        subscription.status = status
        subscription.current_period_start = current_period_start
        subscription.current_period_end = current_period_end
        if trial_end:
            subscription.trial_end = datetime.fromtimestamp(trial_end)
        db.commit()

async def handle_subscription_updated(stripe_sub: dict, db: Session):
    """Handle subscription updated event."""
    subscription_id = stripe_sub.get("id")
    status = stripe_sub.get("status")
    current_period_start = datetime.fromtimestamp(stripe_sub["current_period_start"])
    current_period_end = datetime.fromtimestamp(stripe_sub["current_period_end"])
    cancel_at_period_end = stripe_sub.get("cancel_at_period_end")

    subscription = db.query(Subscription).filter(
        Subscription.stripe_subscription_id == subscription_id
    ).first()

    if subscription:
        subscription.status = status
        subscription.current_period_start = current_period_start
        subscription.current_period_end = current_period_end
        subscription.cancel_at_period_end = cancel_at_period_end
        if cancel_at_period_end and status != "canceled":
            subscription.canceled_at = None
        elif status == "canceled":
            subscription.canceled_at = datetime.utcnow()
        db.commit()

async def handle_subscription_deleted(stripe_sub: dict, db: Session):
    """Handle subscription deleted event."""
    subscription_id = stripe_sub.get("id")

    subscription = db.query(Subscription).filter(
        Subscription.stripe_subscription_id == subscription_id
    ).first()

    if subscription:
        subscription.status = "canceled"
        subscription.canceled_at = datetime.utcnow()
        db.commit()

async def handle_invoice_paid(stripe_invoice: dict, db: Session):
    """Handle invoice paid event."""
    stripe_invoice_id = stripe_invoice.get("id")
    subscription_id = stripe_invoice.get("subscription")
    amount = stripe_invoice.get("amount_paid", 0) / 100  # Convert from cents
    currency = stripe_invoice.get("currency", "usd").upper()
    paid_at = datetime.fromtimestamp(stripe_invoice.get("status_transitions", {}).get("paid_at", datetime.utcnow().timestamp()))
    invoice_url = stripe_invoice.get("hosted_invoice_url")
    pdf_url = stripe_invoice.get("invoice_pdf")
    period_start = datetime.fromtimestamp(stripe_invoice.get("period_start", 0))
    period_end = datetime.fromtimestamp(stripe_invoice.get("period_end", 0))

    # Find subscription
    subscription = db.query(Subscription).filter(
        Subscription.stripe_subscription_id == subscription_id
    ).first()

    if subscription:
        # Create invoice record
        invoice = Invoice(
            subscription_id=subscription.id,
            owner_id=subscription.owner_id,
            stripe_invoice_id=stripe_invoice_id,
            invoice_number=f"INV-{subscription.id}-{int(datetime.utcnow().timestamp())}",
            amount=amount,
            currency=currency,
            status="paid",
            invoice_url=invoice_url,
            pdf_url=pdf_url,
            period_start=period_start,
            period_end=period_end,
            paid_at=paid_at,
        )
        db.add(invoice)
        db.commit()

async def handle_invoice_failed(stripe_invoice: dict, db: Session):
    """Handle invoice payment failed event."""
    subscription_id = stripe_invoice.get("subscription")

    subscription = db.query(Subscription).filter(
        Subscription.stripe_subscription_id == subscription_id
    ).first()

    if subscription:
        subscription.status = "past_due"
        db.commit()

async def track_usage(db: Session, user_id: int, metric: str, quantity: int = 1):
    """Track usage for a user."""
    now = datetime.utcnow()
    period_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    if period_start.month == 12:
        period_end = period_start.replace(year=period_start.year + 1, month=1)
    else:
        period_end = period_start.replace(month=period_start.month + 1)

    # Find subscription
    subscription = await get_user_subscription(db, user_id)
    subscription_id = subscription.id if subscription else None

    usage = UsageRecord(
        owner_id=user_id,
        subscription_id=subscription_id,
        metric=metric,
        quantity=quantity,
        period_start=period_start,
        period_end=period_end,
    )
    db.add(usage)
    db.commit()

async def check_usage_limit(db: Session, user_id: int, metric: str) -> bool:
    """Check if user has exceeded usage limit for a metric."""
    subscription = await get_user_subscription(db, user_id)
    if not subscription:
        return False  # No active subscription

    plan = db.query(SubscriptionPlan).filter(SubscriptionPlan.id == subscription.plan_id).first()
    if not plan:
        return False

    # Get limit from plan
    limit_key = f"{metric}_per_month"
    if metric in ["social_accounts", "team_members", "brands", "automation_workflows"]:
        limit_key = metric

    limit = plan.limits.get(limit_key, 0)
    if limit <= 0:
        return True  # Unlimited

    # Get current usage
    now = datetime.utcnow()
    period_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    usage = db.query(UsageRecord).filter(
        UsageRecord.owner_id == user_id,
        UsageRecord.metric == metric,
        UsageRecord.period_start == period_start,
    ).first()

    current_usage = usage.quantity if usage else 0
    return current_usage < limit
