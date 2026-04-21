"""FlashEngine API — Main application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from config import get_settings

# Import all models so they're registered with Base
from models import User, Folder, Deck, Card, ReviewLog

# Import routers
from routes.auth import router as auth_router
from routes.folders import router as folders_router
from routes.decks import router as decks_router
from routes.cards import router as cards_router
from routes.study import router as study_router
from routes.analytics import router as analytics_router
from routes.chat import router as chat_router

settings = get_settings()

app = FastAPI(
    title="FlashEngine API",
    description="AI-powered flashcard learning platform with FSRS spaced repetition",
    version="2.0.0",
)

# CORS — allow all origins (Nginx handles same-origin in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers under /api prefix
app.include_router(auth_router, prefix="/api")
app.include_router(folders_router, prefix="/api")
app.include_router(decks_router, prefix="/api")
app.include_router(cards_router, prefix="/api")
app.include_router(study_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(chat_router, prefix="/api")

@app.on_event("startup")
def on_startup():
    """Create all database tables on startup."""
    try:
        Base.metadata.create_all(bind=engine)
        print("✅ Database tables created")
    except Exception as e:
        print(f"❌ Database error: {e}")
        print("   Make sure PostgreSQL is running and the database exists.")
        print("   Run: sudo -u postgres psql -c \"CREATE DATABASE flashcard_engine OWNER flashengine;\"")
        raise


@app.get("/")
def root():
    return {"status": "FlashEngine API v2.0 running", "docs": "/docs"}