from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class FolderCreate(BaseModel):
    name: str
    parent_id: Optional[str] = None
    color: Optional[str] = "#6366f1"


class FolderUpdate(BaseModel):
    name: Optional[str] = None
    parent_id: Optional[str] = None
    color: Optional[str] = None


class FolderResponse(BaseModel):
    id: str
    name: str
    parent_id: Optional[str]
    color: str
    created_at: datetime

    class Config:
        from_attributes = True


class DeckCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    folder_id: Optional[str] = None


class DeckUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    folder_id: Optional[str] = None


class DeckResponse(BaseModel):
    id: str
    name: str
    description: str
    folder_id: Optional[str]
    card_count: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DeckWithProgress(DeckResponse):
    total_cards: int = 0
    mastered: int = 0
    learning: int = 0
    new_cards: int = 0
    due_today: int = 0
    mastery_pct: float = 0.0
