"""Smart difficulty classification based on user review history."""

from sqlalchemy.orm import Session
from sqlalchemy import func
from models.card import Card
from models.review import ReviewLog


def classify_difficulty(db: Session, card_id: str) -> str:
    """
    Classify a card's difficulty based on review history.
    Returns: 'easy', 'medium', or 'hard'
    """
    reviews = (
        db.query(ReviewLog)
        .filter(ReviewLog.card_id == card_id)
        .order_by(ReviewLog.reviewed_at.desc())
        .limit(10)
        .all()
    )

    if not reviews:
        return "medium"

    total = len(reviews)
    again_count = sum(1 for r in reviews if r.rating == 1)
    easy_count = sum(1 for r in reviews if r.rating == 4)
    avg_rating = sum(r.rating for r in reviews) / total

    # Classification logic
    if again_count / total >= 0.4 or avg_rating < 2.0:
        return "hard"
    elif easy_count / total >= 0.5 or avg_rating >= 3.5:
        return "easy"
    else:
        return "medium"


def update_card_difficulties(db: Session, deck_id: str):
    """
    Batch update difficulty classifications for all cards in a deck.
    Maps classification to FSRS-compatible difficulty values.
    """
    cards = db.query(Card).filter(Card.deck_id == deck_id).all()

    difficulty_map = {"easy": 0.15, "medium": 0.3, "hard": 0.6}

    for card in cards:
        classification = classify_difficulty(db, card.id)
        # Only auto-adjust if the card has enough review history
        reviews_count = (
            db.query(func.count(ReviewLog.id))
            .filter(ReviewLog.card_id == card.id)
            .scalar()
        )
        if reviews_count >= 3:
            card.difficulty = difficulty_map.get(classification, 0.3)

    db.commit()


def get_difficulty_label(difficulty: float) -> str:
    """Convert FSRS difficulty value to human-readable label."""
    if difficulty <= 0.2:
        return "easy"
    elif difficulty <= 0.45:
        return "medium"
    else:
        return "hard"
