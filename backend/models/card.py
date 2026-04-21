import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, DateTime, Date, ForeignKey, Integer, Float, Text
from sqlalchemy.orm import relationship
from database import Base


class Card(Base):
    __tablename__ = "cards"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    deck_id = Column(String, ForeignKey("decks.id", ondelete="CASCADE"), nullable=False, index=True)

    # Content
    front = Column(Text, nullable=False)
    back = Column(Text, nullable=False)
    topic = Column(String, default="General")
    card_type = Column(String, default="definition")  # definition, concept, example, misconception

    # FSRS fields
    difficulty = Column(Float, default=0.3)      # FSRS difficulty (0-1)
    stability = Column(Float, default=0.0)       # Memory stability in days
    state = Column(Integer, default=0)           # 0=New, 1=Learning, 2=Review, 3=Relearning
    reps = Column(Integer, default=0)
    lapses = Column(Integer, default=0)
    elapsed_days = Column(Integer, default=0)
    scheduled_days = Column(Integer, default=0)
    due = Column(DateTime, default=datetime.utcnow)
    last_review = Column(DateTime, nullable=True)

    # Legacy SM-2 compat
    ease_factor = Column(Float, default=2.5)
    interval = Column(Integer, default=0)

    created_at = Column(DateTime, default=datetime.utcnow)

    deck = relationship("Deck", back_populates="cards")
    reviews = relationship("ReviewLog", back_populates="card", cascade="all, delete-orphan")
