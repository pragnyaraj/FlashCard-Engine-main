"""Study session and review routes with FSRS scheduling."""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import uuid

from database import get_db
from models.user import User
from models.deck import Deck
from models.card import Card
from models.review import ReviewLog
from schemas.card import ReviewRequest, ReviewResponse
from routes.auth import get_current_user
from services.fsrs import CardState, schedule_card

router = APIRouter(prefix="/study", tags=["study"])


@router.get("/due/{deck_id}")
def get_due_cards(
    deck_id: str,
    limit: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get cards that are due for review in a deck."""
    deck = db.query(Deck).filter(Deck.id == deck_id, Deck.user_id == current_user.id).first()
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    now = datetime.utcnow()

    # Get new cards first, then due cards, ordered by due date
    new_cards = (
        db.query(Card)
        .filter(Card.deck_id == deck_id, Card.state == 0)
        .limit(limit)
        .all()
    )

    due_cards = (
        db.query(Card)
        .filter(Card.deck_id == deck_id, Card.state > 0, Card.due <= now)
        .order_by(Card.due)
        .limit(limit)
        .all()
    )

    # Mix: due reviews first, then new cards
    combined = due_cards + new_cards
    return combined[:limit]


@router.post("/review", response_model=ReviewResponse)
def review_card(
    req: ReviewRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit a review rating for a card using FSRS scheduling."""
    if req.rating < 1 or req.rating > 4:
        raise HTTPException(status_code=400, detail="Rating must be 1-4 (Again/Hard/Good/Easy)")

    card = db.query(Card).filter(Card.id == req.card_id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    # Verify user owns this card's deck
    deck = db.query(Deck).filter(Deck.id == card.deck_id, Deck.user_id == current_user.id).first()
    if not deck:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Build current state
    now = datetime.utcnow()
    current_state = CardState(
        difficulty=card.difficulty,
        stability=card.stability,
        state=card.state,
        reps=card.reps,
        lapses=card.lapses,
        elapsed_days=card.elapsed_days,
        scheduled_days=card.scheduled_days,
        due=card.due,
        last_review=card.last_review,
    )

    # Schedule using FSRS
    result = schedule_card(current_state, req.rating, now)

    # Update card
    card.difficulty = result.difficulty
    card.stability = result.stability
    card.state = result.state
    card.reps = result.reps
    card.lapses = result.lapses
    card.elapsed_days = result.elapsed_days
    card.scheduled_days = result.scheduled_days
    card.due = result.due
    card.last_review = now

    # Log the review
    review_log = ReviewLog(
        id=str(uuid.uuid4()),
        card_id=card.id,
        user_id=current_user.id,
        rating=req.rating,
        state=result.state,
        elapsed_days=result.elapsed_days,
        scheduled_days=result.scheduled_days,
        difficulty=result.difficulty,
        stability=result.stability,
    )
    db.add(review_log)
    db.commit()

    return ReviewResponse(
        card_id=card.id,
        rating=req.rating,
        new_state=result.state,
        next_review=result.due,
        interval_days=result.scheduled_days,
        stability=result.stability,
        difficulty=result.difficulty,
    )
