from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class CardResponse(BaseModel):
    id: str
    deck_id: str
    front: str
    back: str
    topic: str
    card_type: str
    difficulty: float
    stability: float
    state: int
    reps: int
    lapses: int
    due: datetime
    last_review: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class CardCreate(BaseModel):
    front: str
    back: str
    topic: Optional[str] = "General"
    card_type: Optional[str] = "definition"


class GenerateRequest(BaseModel):
    text: Optional[str] = None
    # File upload handled separately via UploadFile


class ReviewRequest(BaseModel):
    card_id: str
    rating: int  # 1=Again, 2=Hard, 3=Good, 4=Easy


class ReviewResponse(BaseModel):
    card_id: str
    rating: int
    new_state: int
    next_review: datetime
    interval_days: int
    stability: float
    difficulty: float
