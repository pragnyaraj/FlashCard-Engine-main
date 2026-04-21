from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class ReviewLogResponse(BaseModel):
    id: str
    card_id: str
    rating: int
    state: int
    reviewed_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_cards: int
    cards_reviewed_today: int
    accuracy_pct: float
    current_streak: int
    longest_streak: int
    due_today: int
    mastered: int
    learning: int
    new_cards: int


class HeatmapDay(BaseModel):
    date: str
    count: int
    level: int  # 0-4 intensity


class WeakTopic(BaseModel):
    topic: str
    total_reviews: int
    incorrect_count: int
    accuracy_pct: float


class DailyActivity(BaseModel):
    date: str
    cards_reviewed: int
    accuracy_pct: float


class AnalyticsResponse(BaseModel):
    dashboard: DashboardStats
    heatmap: List[HeatmapDay]
    weak_topics: List[WeakTopic]
    daily_activity: List[DailyActivity]
