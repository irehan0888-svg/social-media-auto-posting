from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime

from app.api import deps
from app.models.models import User
from app.models.automation import AutomationWorkflow, AutomationExecution, SocialAnalytics, PostAnalytics

router = APIRouter()

# Request/Response Models
class WorkflowCreateRequest(BaseModel):
    name: str
    description: Optional[str] = None
    trigger_type: str
    trigger_config: dict
    workflow_data: dict
    brand_id: Optional[int] = None

class WorkflowUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    trigger_type: Optional[str] = None
    trigger_config: Optional[dict] = None
    workflow_data: Optional[dict] = None
    is_active: Optional[bool] = None

class WorkflowResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    trigger_type: str
    trigger_config: dict
    workflow_data: dict
    is_active: bool
    last_run_at: Optional[datetime]
    next_run_at: Optional[datetime]
    run_count: int
    created_at: datetime

    class Config:
        from_attributes = True

@router.post("/workflows", response_model=WorkflowResponse)
def create_workflow(
    request: WorkflowCreateRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> AutomationWorkflow:
    """Create a new automation workflow."""
    workflow = AutomationWorkflow(
        owner_id=current_user.id,
        name=request.name,
        description=request.description,
        trigger_type=request.trigger_type,
        trigger_config=request.trigger_config,
        workflow_data=request.workflow_data,
        brand_id=request.brand_id,
    )
    db.add(workflow)
    db.commit()
    db.refresh(workflow)
    return workflow

@router.get("/workflows", response_model=List[WorkflowResponse])
def get_workflows(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
    is_active: Optional[bool] = None,
) -> List[AutomationWorkflow]:
    """Get all workflows for the current user."""
    query = db.query(AutomationWorkflow).filter(AutomationWorkflow.owner_id == current_user.id)
    if is_active is not None:
        query = query.filter(AutomationWorkflow.is_active == is_active)
    return query.order_by(AutomationWorkflow.created_at.desc()).all()

@router.get("/workflows/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(
    workflow_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> AutomationWorkflow:
    """Get a specific workflow with full data."""
    workflow = db.query(AutomationWorkflow).filter(
        AutomationWorkflow.id == workflow_id,
        AutomationWorkflow.owner_id == current_user.id
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return workflow

@router.put("/workflows/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(
    workflow_id: int,
    request: WorkflowUpdateRequest,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> AutomationWorkflow:
    """Update a workflow."""
    workflow = db.query(AutomationWorkflow).filter(
        AutomationWorkflow.id == workflow_id,
        AutomationWorkflow.owner_id == current_user.id
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    update_data = request.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(workflow, key, value)

    db.commit()
    db.refresh(workflow)
    return workflow

@router.delete("/workflows/{workflow_id}")
def delete_workflow(
    workflow_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Delete a workflow."""
    workflow = db.query(AutomationWorkflow).filter(
        AutomationWorkflow.id == workflow_id,
        AutomationWorkflow.owner_id == current_user.id
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    db.delete(workflow)
    db.commit()
    return {"message": "Workflow deleted successfully"}

@router.post("/workflows/{workflow_id}/execute")
def execute_workflow(
    workflow_id: int,
    trigger_data: Optional[dict] = None,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Manually trigger workflow execution."""
    workflow = db.query(AutomationWorkflow).filter(
        AutomationWorkflow.id == workflow_id,
        AutomationWorkflow.owner_id == current_user.id
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    # Create execution record
    execution = AutomationExecution(
        workflow_id=workflow.id,
        trigger_data=trigger_data or {},
    )
    db.add(execution)
    db.commit()
    db.refresh(execution)

    # In production, this would trigger a Celery task
    # For now, we just return the execution ID
    return {
        "message": "Workflow execution started",
        "execution_id": execution.id,
        "workflow_name": workflow.name
    }

@router.get("/workflows/{workflow_id}/executions")
def get_workflow_executions(
    workflow_id: int,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
    skip: int = 0,
    limit: int = 50,
) -> dict:
    """Get execution history for a workflow."""
    workflow = db.query(AutomationWorkflow).filter(
        AutomationWorkflow.id == workflow_id,
        AutomationWorkflow.owner_id == current_user.id
    ).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")

    executions = db.query(AutomationExecution).filter(
        AutomationExecution.workflow_id == workflow_id
    ).order_by(AutomationExecution.started_at.desc()).offset(skip).limit(limit).all()

    return {
        "executions": [
            {
                "id": e.id,
                "status": e.status,
                "trigger_data": e.trigger_data,
                "result_data": e.result_data,
                "error_message": e.error_message,
                "started_at": e.started_at.isoformat() if e.started_at else None,
                "completed_at": e.completed_at.isoformat() if e.completed_at else None,
            }
            for e in executions
        ]
    }

# Analytics endpoints
@router.get("/analytics/social")
def get_social_analytics(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
    platform: Optional[str] = None,
    account_id: Optional[int] = None,
    days: int = 30,
) -> dict:
    """Get social media analytics for connected accounts."""
    from datetime import datetime, timedelta

    start_date = datetime.utcnow() - timedelta(days=days)

    query = db.query(SocialAnalytics).filter(
        SocialAnalytics.owner_id == current_user.id,
        SocialAnalytics.date >= start_date
    )

    if platform:
        query = query.filter(SocialAnalytics.platform == platform)
    if account_id:
        query = query.filter(SocialAnalytics.social_account_id == account_id)

    analytics = query.order_by(SocialAnalytics.date.desc()).all()

    # Aggregate data
    summary = {}
    for a in analytics:
        if a.platform not in summary:
            summary[a.platform] = {
                "followers": 0,
                "posts": 0,
                "impressions": 0,
                "reach": 0,
                "engagement": 0,
                "followers_history": [],
            }
        if a.followers:
            summary[a.platform]["followers"] = a.followers
        if a.posts_count:
            summary[a.platform]["posts"] += a.posts_count
        if a.impressions:
            summary[a.platform]["impressions"] += a.impressions
        if a.reach:
            summary[a.platform]["reach"] += a.reach
        if a.likes and a.comments and a.shares:
            summary[a.platform]["engagement"] += a.likes + a.comments + a.shares
        if a.followers:
            summary[a.platform]["followers_history"].append({
                "date": a.date.isoformat(),
                "followers": a.followers,
            })

    return {
        "summary": summary,
        "raw_data": [
            {
                "id": a.id,
                "platform": a.platform,
                "date": a.date.isoformat(),
                "followers": a.followers,
                "posts": a.posts_count,
                "impressions": a.impressions,
                "reach": a.reach,
                "likes": a.likes,
                "comments": a.comments,
                "shares": a.shares,
                "clicks": a.clicks,
                "engagement_rate": a.engagement_rate,
            }
            for a in analytics
        ]
    }

@router.get("/analytics/posts")
def get_post_analytics(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
    platform: Optional[str] = None,
    days: int = 30,
) -> dict:
    """Get post-level analytics."""
    from datetime import datetime, timedelta

    start_date = datetime.utcnow() - timedelta(days=days)

    query = db.query(PostAnalytics).filter(
        PostAnalytics.owner_id == current_user.id,
        PostAnalytics.fetched_at >= start_date
    )

    if platform:
        query = query.filter(PostAnalytics.platform == platform)

    analytics = query.order_by(PostAnalytics.fetched_at.desc()).all()

    return {
        "posts": [
            {
                "id": a.id,
                "post_id": a.post_id,
                "platform": a.platform,
                "platform_post_id": a.platform_post_id,
                "impressions": a.impressions,
                "reach": a.reach,
                "likes": a.likes,
                "comments": a.comments,
                "shares": a.shares,
                "clicks": a.clicks,
                "engagement_rate": a.engagement_rate,
                "video_views": a.video_views,
                "fetched_at": a.fetched_at.isoformat() if a.fetched_at else None,
            }
            for a in analytics
        ]
    }

@router.get("/analytics/overview")
def get_analytics_overview(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_active_user),
) -> dict:
    """Get high-level analytics overview for dashboard."""
    # This would aggregate data from social_analytics and post_analytics
    # For now, return mock structure
    return {
        "total_followers": 0,
        "total_posts": 0,
        "total_impressions": 0,
        "total_engagement": 0,
        "engagement_rate": 0.0,
        "followers_growth": 0.0,
        "platform_breakdown": {},
        "top_posts": [],
    }