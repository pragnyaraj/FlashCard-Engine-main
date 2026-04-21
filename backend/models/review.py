import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Float
from sqlalchemy.orm import relationship
from database import Base


class ReviewLog(Base):
    __tablename__ = "review_logs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    card_id = Column(String, ForeignKey("cards.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    rating = Column(Integer, nullable=False)  # 1=Again, 2=Hard, 3=Good, 4=Easy
    state = Column(Integer, default=0)
    elapsed_days = Column(Integer, default=0)
    scheduled_days = Column(Integer, default=0)
    difficulty = Column(Float, default=0.3)
    stability = Column(Float, default=0.0)

    reviewed_at = Column(DateTime, default=datetime.utcnow, index=True)

    card = relationship("Card", back_populates="reviews")
