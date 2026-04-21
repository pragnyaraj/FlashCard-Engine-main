"""Deck CRUD routes with progress info."""

import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models.user import User
from models.deck import Deck
from models.card import Card
from schemas.deck import DeckCreate, DeckUpdate, DeckResponse, DeckWithProgress
from routes.auth import get_current_user

router = APIRouter(prefix="/decks", tags=["decks"])


def get_deck_progress(db: Session, deck_id: str) -> dict:
    """Calculate progress stats for a deck."""
    cards = db.query(Card).filter(Card.deck_id == deck_id).all()
    total = len(cards)
    if total == 0:
        return {"total_cards": 0, "mastered": 0, "learning": 0, "new_cards": 0, "due_today": 0, "mastery_pct": 0}

    now = datetime.utcnow()
    mastered = sum(1 for c in cards if c.state == 2 and c.reps >= 3)
    learning = sum(1 for c in cards if c.state in (1, 3))
    new_cards = sum(1 for c in cards if c.state == 0)
    due_today = sum(1 for c in cards if c.due <= now)
    mastery_pct = round((mastered / total) * 100, 1)

    return {
        "total_cards": total,
        "mastered": mastered,
        "learning": learning,
        "new_cards": new_cards,
        "due_today": due_today,
        "mastery_pct": mastery_pct,
    }


@router.get("/", response_model=list[DeckWithProgress])
def list_decks(
    folder_id: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all decks for the current user, optionally filtered by folder."""
    query = db.query(Deck).filter(Deck.user_id == current_user.id)
    if folder_id:
        query = query.filter(Deck.folder_id == folder_id)
    decks = query.order_by(Deck.updated_at.desc()).all()

    result = []
    for deck in decks:
        progress = get_deck_progress(db, deck.id)
        deck_data = DeckWithProgress(
            id=deck.id,
            name=deck.name,
            description=deck.description,
            folder_id=deck.folder_id,
            card_count=deck.card_count,
            created_at=deck.created_at,
            updated_at=deck.updated_at,
            **progress,
        )
        result.append(deck_data)

    return result


@router.post("/", response_model=DeckResponse)
def create_deck(
    data: DeckCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new deck."""
    deck = Deck(
        id=str(uuid.uuid4()),
        user_id=current_user.id,
        name=data.name,
        description=data.description or "",
        folder_id=data.folder_id,
    )
    db.add(deck)
    db.commit()
    db.refresh(deck)
    return deck


@router.get("/{deck_id}", response_model=DeckWithProgress)
def get_deck(
    deck_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a single deck with progress info."""
    deck = (
        db.query(Deck)
        .filter(Deck.id == deck_id, Deck.user_id == current_user.id)
        .first()
    )
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    progress = get_deck_progress(db, deck.id)
    return DeckWithProgress(
        id=deck.id,
        name=deck.name,
        description=deck.description,
        folder_id=deck.folder_id,
        card_count=deck.card_count,
        created_at=deck.created_at,
        updated_at=deck.updated_at,
        **progress,
    )


@router.put("/{deck_id}", response_model=DeckResponse)
def update_deck(
    deck_id: str,
    data: DeckUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update a deck."""
    deck = (
        db.query(Deck)
        .filter(Deck.id == deck_id, Deck.user_id == current_user.id)
        .first()
    )
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    if data.name is not None:
        deck.name = data.name
    if data.description is not None:
        deck.description = data.description
    if data.folder_id is not None:
        deck.folder_id = data.folder_id

    deck.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(deck)
    return deck


@router.delete("/{deck_id}")
def delete_deck(
    deck_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a deck and all its cards."""
    deck = (
        db.query(Deck)
        .filter(Deck.id == deck_id, Deck.user_id == current_user.id)
        .first()
    )
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    db.delete(deck)
    db.commit()
    return {"message": "Deck deleted"}
