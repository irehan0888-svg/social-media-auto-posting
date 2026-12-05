from datetime import datetime
from typing import Optional, List
from sqlalchemy import String, Text, ForeignKey, DateTime, Boolean, JSON, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.db.base_class import Base

class Post(Base):
    __tablename__ = "posts"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    organization_id: Mapped[Optional[int]] = mapped_column(ForeignKey("organizations.id"), nullable=True)
    brand_id: Mapped[Optional[int]] = mapped_column(ForeignKey("brands.id"), nullable=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    media_file_ids: Mapped[Optional[list]] = mapped_column(JSON, nullable=True) # List of MediaFile IDs
    platforms: Mapped[list] = mapped_column(JSON, nullable=False) # List of platforms ['facebook', 'instagram', ...]
    social_account_ids: Mapped[list] = mapped_column(JSON, nullable=False) # List of SocialAccount IDs
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="draft") # draft, scheduled, publishing, published, failed
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    publish_history: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True) # Per-platform status/response
    is_recurring: Mapped[bool] = mapped_column(Boolean, default=False)
    recurring_config: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships
    owner: Mapped["User"] = relationship("User", backref="posts")
    organization: Mapped[Optional["Organization"]] = relationship("Organization", backref="posts")
    brand: Mapped[Optional["Brand"]] = relationship("Brand", backref="posts")

class Campaign(Base):
    __tablename__ = "campaigns"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    organization_id: Mapped[Optional[int]] = mapped_column(ForeignKey("organizations.id"), nullable=True)
    brand_id: Mapped[Optional[int]] = mapped_column(ForeignKey("brands.id"), nullable=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    end_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="active") # active, completed, paused
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    owner: Mapped["User"] = relationship("User", backref="campaigns")
    brand: Mapped[Optional["Brand"]] = relationship("Brand", backref="campaigns")
    posts: Mapped[List["Post"]] = relationship("Post", secondary="campaign_posts", backref="campaigns")

class CampaignPost(Base):
    __tablename__ = "campaign_posts"
    campaign_id: Mapped[int] = mapped_column(ForeignKey("campaigns.id"), primary_key=True)
    post_id: Mapped[int] = mapped_column(ForeignKey("posts.id"), primary_key=True)
