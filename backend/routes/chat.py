"""AI study assistant chat route."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from sqlalchemy.orm import Session

from database import get_db
from models.user import User
from models.card import Card
from models.deck import Deck
from routes.auth import get_current_user
from services.ai_chat import chat_with_context

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatMessage(BaseModel):
    message: str
    conversation_history: list[dict] = []
    card_id: Optional[str] = None
    deck_id: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str


@router.post("/", response_model=ChatResponse)
def chat(
    data: ChatMessage,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a message to the AI study assistant."""
    card_context = None
    deck_name = None

    if data.card_id:
        card = db.query(Card).filter(Card.id == data.card_id).first()
        if card:
            card_context = {"front": card.front, "back": card.back}
            deck = db.query(Deck).filter(Deck.id == card.deck_id).first()
            if deck:
                deck_name = deck.name

    if data.deck_id and not deck_name:
        deck = db.query(Deck).filter(Deck.id == data.deck_id).first()
        if deck:
            deck_name = deck.name

    reply = chat_with_context(
        message=data.message,
        conversation_history=data.conversation_history,
        card_context=card_context,
        deck_name=deck_name,
    )

    return ChatResponse(reply=reply)
