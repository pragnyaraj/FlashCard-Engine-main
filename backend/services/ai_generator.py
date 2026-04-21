"""AI-powered flashcard generation from text and PDF files."""

import json
import fitz  # PyMuPDF
import os
import re
import time
from config import get_settings


_client = None

def get_groq_client():
    global _client
    if _client is None:
        from groq import Groq
        settings = get_settings()
        _client = Groq(api_key=settings.GROQ_API_KEY)
    return _client


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text content from PDF bytes."""
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    text = ""
    for page in doc:
        text += page.get_text()
    return text


def split_text(text: str, chunk_size: int = 4000, overlap: int = 200) -> list[str]:
    """Split text into overlapping chunks for processing."""
    chunks = []
    i = 0
    while i < len(text):
        chunks.append(text[i:i + chunk_size])
        i += chunk_size - overlap
    return chunks


def deduplicate_cards(cards: list[dict]) -> list[dict]:
    """Remove duplicate cards based on front text."""
    seen = set()
    unique = []
    for card in cards:
        key = card.get("front", "").strip().lower()
        if key and key not in seen:
            seen.add(key)
            unique.append(card)
    return unique


def generate_cards_from_text(text: str) -> list[dict]:
    """
    Generate flashcards from text using Groq LLM.
    Splits into chunks, generates cards, deduplicates.
    Returns up to 100 cards.
    """
    chunks = split_text(text)
    all_cards = []

    for chunk in chunks:
        prompt = f"""You are an expert curriculum designer trained in cognitive science.

Given the educational content below, generate flashcards at multiple levels:
- Core definitions (what is X)
- Conceptual relationships (how does X relate to Y)
- Edge cases (when does X NOT apply)
- Worked examples (apply X to solve this)
- Common misconceptions (students think X but actually Y)

Rules:
- Each card must be atomic, one idea only
- Front must be a genuine question
- Back must be complete but concise, 2-4 sentences max
- Generate minimum 15 cards, maximum 30
- Tag each card with topic, difficulty (1, 2, or 3), card_type

Return ONLY a valid JSON array. No explanation. No markdown. Just the array.

Format:
[
  {{
    "front": "question here",
    "back": "answer here",
    "topic": "topic name",
    "difficulty": 2,
    "card_type": "definition"
  }}
]

Content:
{chunk}"""

        for attempt in range(2):
            try:
                response = get_groq_client().chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    max_tokens=2000,
                    temperature=0.3,
                    messages=[{"role": "user", "content": prompt}]
                )
                raw = response.choices[0].message.content.strip()

                match = re.search(r'\[.*\]', raw, re.DOTALL)
                if match:
                    raw = match.group(0)
                else:
                    print("Warning: could not extract JSON from response")
                    continue

                cards = json.loads(raw.strip())
                if not cards:
                    print("Warning: empty card list from chunk")
                    continue

                all_cards.extend(cards)
                print(f"Generated {len(cards)} cards from chunk")
                break

            except Exception as e:
                print(f"Attempt {attempt + 1} failed: {e}")
                if attempt == 1:
                    print("Skipping chunk after retry")
                else:
                    time.sleep(2)

    return deduplicate_cards(all_cards)[:100]
