"""Analytics routes for dashboard, heatmap, and performance data."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from routes.auth import get_current_user
from services.analytics import (
    get_dashboard_stats,
    get_heatmap_data,
    get_weak_topics,
    get_daily_activity,
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/dashboard")
def dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get dashboard statistics."""
    return get_dashboard_stats(db, current_user.id)


@router.get("/heatmap")
def heatmap(
    days: int = 365,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get activity heatmap data."""
    return get_heatmap_data(db, current_user.id, days)


@router.get("/weak-topics")
def weak_topics(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get weak topics based on review history."""
    return get_weak_topics(db, current_user.id, limit)


@router.get("/daily-activity")
def daily_activity(
    days: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get daily review activity for charts."""
    return get_daily_activity(db, current_user.id, days)
