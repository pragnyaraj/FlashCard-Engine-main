"""Context-aware AI study assistant using Groq LLM."""

from config import get_settings
from typing import Optional


_client = None

def get_groq_client():
    global _client
    if _client is None:
        from groq import Groq
        settings = get_settings()
        _client = Groq(api_key=settings.GROQ_API_KEY)
    return _client

SYSTEM_PROMPT = """You are FlashEngine AI, a friendly and expert study assistant.
You help students understand concepts from their flashcard decks.

Your capabilities:
- Explain flashcard answers in simpler terms
- Provide additional examples and analogies
- Break down complex topics step by step
- Help identify connections between concepts
- Quiz the student on material

Guidelines:
- Be concise but thorough
- Use bullet points and numbered lists for clarity
- Include examples when helpful
- If you don't know something, say so
- Keep responses under 300 words unless asked for more detail
- Use markdown formatting for readability"""


def chat_with_context(
    message: str,
    conversation_history: list[dict],
    card_context: Optional[dict] = None,
    deck_name: Optional[str] = None,
) -> str:
    """
    Send a message to the AI assistant with optional card/deck context.

    Args:
        message: User's message
        conversation_history: List of previous messages [{"role": "user/assistant", "content": "..."}]
        card_context: Optional dict with "front" and "back" of current card
        deck_name: Optional name of the active deck
    """
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]

    # Add context if available
    if card_context or deck_name:
        context_parts = []
        if deck_name:
            context_parts.append(f"The student is studying the deck: \"{deck_name}\"")
        if card_context:
            context_parts.append(
                f"Current flashcard:\n"
                f"Q: {card_context.get('front', '')}\n"
                f"A: {card_context.get('back', '')}"
            )
        context_msg = "\n".join(context_parts)
        messages.append({
            "role": "system",
            "content": f"Context:\n{context_msg}"
        })

    # Add conversation history (keep last 20 messages)
    for msg in conversation_history[-20:]:
        messages.append({"role": msg["role"], "content": msg["content"]})

    # Add current message
    messages.append({"role": "user", "content": message})

    try:
        response = get_groq_client().chat.completions.create(
            model="llama-3.3-70b-versatile",
            max_tokens=1000,
            temperature=0.7,
            messages=messages,
        )
        return response.choices[0].message.content.strip()
    except Exception as e:
        return f"Sorry, I encountered an error: {str(e)}. Please try again."
