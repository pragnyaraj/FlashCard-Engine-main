"""Card operations and AI generation routes."""

import uuid
from datetime import datetime
from functools import partial
import asyncio
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional

from database import get_db
from models.user import User
from models.deck import Deck
from models.card import Card
from schemas.card import CardResponse, CardCreate
from routes.auth import get_current_user
from services.ai_generator import extract_text_from_pdf, generate_cards_from_text

router = APIRouter(prefix="/cards", tags=["cards"])


@router.get("/deck/{deck_id}", response_model=list[CardResponse])
def get_cards(
    deck_id: str,
    limit: int = 100,
    offset: int = 0,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all cards in a deck."""
    deck = db.query(Deck).filter(Deck.id == deck_id, Deck.user_id == current_user.id).first()
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    cards = (
        db.query(Card)
        .filter(Card.deck_id == deck_id)
        .order_by(Card.created_at)
        .offset(offset)
        .limit(limit)
        .all()
    )
    return cards


@router.post("/deck/{deck_id}", response_model=CardResponse)
def create_card(
    deck_id: str,
    data: CardCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Manually create a card in a deck."""
    deck = db.query(Deck).filter(Deck.id == deck_id, Deck.user_id == current_user.id).first()
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")

    card = Card(
        id=str(uuid.uuid4()),
        deck_id=deck_id,
        front=data.front,
        back=data.back,
        topic=data.topic,
        card_type=data.card_type,
    )
    db.add(card)
    deck.card_count += 1
    db.commit()
    db.refresh(card)
    return card


@router.delete("/{card_id}")
def delete_card(
    card_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a card."""
    card = db.query(Card).filter(Card.id == card_id).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    deck = db.query(Deck).filter(Deck.id == card.deck_id, Deck.user_id == current_user.id).first()
    if not deck:
        raise HTTPException(status_code=403, detail="Not authorized")

    deck.card_count = max(0, deck.card_count - 1)
    db.delete(card)
    db.commit()
    return {"message": "Card deleted"}


@router.post("/generate")
async def generate_cards(
    file: Optional[UploadFile] = File(None),
    text: Optional[str] = Form(None),
    deck_name: Optional[str] = Form(None),
    deck_id: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate flashcards from PDF upload or raw text using AI."""
    # Get text content
    content = ""
    if file and file.filename:
        if not file.filename.endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF files allowed")
        file_bytes = await file.read()
        if len(file_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="File too large. Max 10MB.")
        content = extract_text_from_pdf(file_bytes)
    elif text:
        content = text
    else:
        raise HTTPException(status_code=400, detail="Provide either a PDF file or text")

    if not content.strip():
        raise HTTPException(status_code=400, detail="No text content found")

    # Generate cards via AI
    loop = asyncio.get_running_loop()
    raw_cards = await loop.run_in_executor(None, partial(generate_cards_from_text, content))

    if not raw_cards:
        raise HTTPException(status_code=500, detail="Failed to generate cards")

    # Create or use existing deck
    if deck_id:
        deck = db.query(Deck).filter(Deck.id == deck_id, Deck.user_id == current_user.id).first()
        if not deck:
            raise HTTPException(status_code=404, detail="Deck not found")
    else:
        name = deck_name or (file.filename.replace(".pdf", "") if file and file.filename else "Generated Deck")
        deck = Deck(
            id=str(uuid.uuid4()),
            user_id=current_user.id,
            name=name,
        )
        db.add(deck)

    # Store cards
    for raw in raw_cards:
        card = Card(
            id=str(uuid.uuid4()),
            deck_id=deck.id,
            front=raw.get("front", ""),
            back=raw.get("back", ""),
            topic=raw.get("topic", "General"),
            card_type=raw.get("card_type", "definition"),
        )
        db.add(card)

    deck.card_count = (
        db.query(Card).filter(Card.deck_id == deck.id).count() + len(raw_cards)
    )
    db.commit()

    return {
        "deck_id": deck.id,
        "deck_name": deck.name,
        "cards_generated": len(raw_cards),
    }
