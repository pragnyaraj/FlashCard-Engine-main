"""Analytics computation service for dashboard, heatmap, and weak topics."""

from datetime import datetime, timedelta, date
from sqlalchemy.orm import Session
from sqlalchemy import func, case, and_
from collections import defaultdict

from models.card import Card
from models.deck import Deck
from models.review import ReviewLog


def get_dashboard_stats(db: Session, user_id: str) -> dict:
    """Compute dashboard statistics for a user."""
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    # Total cards across all user's decks
    user_deck_ids = [d.id for d in db.query(Deck.id).filter(Deck.user_id == user_id).all()]

    total_cards = (
        db.query(func.count(Card.id))
        .filter(Card.deck_id.in_(user_deck_ids))
        .scalar()
    ) if user_deck_ids else 0

    # Cards reviewed today
    cards_reviewed_today = (
        db.query(func.count(ReviewLog.id))
        .filter(
            ReviewLog.user_id == user_id,
            ReviewLog.reviewed_at >= today_start,
        )
        .scalar()
    )

    # Accuracy (last 30 days) - ratings 3+ count as correct
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    total_reviews_30d = (
        db.query(func.count(ReviewLog.id))
        .filter(
            ReviewLog.user_id == user_id,
            ReviewLog.reviewed_at >= thirty_days_ago,
        )
        .scalar()
    )
    correct_reviews_30d = (
        db.query(func.count(ReviewLog.id))
        .filter(
            ReviewLog.user_id == user_id,
            ReviewLog.reviewed_at >= thirty_days_ago,
            ReviewLog.rating >= 3,
        )
        .scalar()
    )
    accuracy_pct = round((correct_reviews_30d / total_reviews_30d * 100), 1) if total_reviews_30d > 0 else 0.0

    # Study streak
    current_streak, longest_streak = compute_streaks(db, user_id)

    # Due today
    now = datetime.utcnow()
    due_today = (
        db.query(func.count(Card.id))
        .filter(
            Card.deck_id.in_(user_deck_ids),
            Card.due <= now,
        )
        .scalar()
    ) if user_deck_ids else 0

    # Card state breakdown
    mastered = (
        db.query(func.count(Card.id))
        .filter(Card.deck_id.in_(user_deck_ids), Card.state == 2, Card.reps >= 3)
        .scalar()
    ) if user_deck_ids else 0

    learning = (
        db.query(func.count(Card.id))
        .filter(Card.deck_id.in_(user_deck_ids), Card.state.in_([1, 3]))
        .scalar()
    ) if user_deck_ids else 0

    new_cards = (
        db.query(func.count(Card.id))
        .filter(Card.deck_id.in_(user_deck_ids), Card.state == 0)
        .scalar()
    ) if user_deck_ids else 0

    return {
        "total_cards": total_cards,
        "cards_reviewed_today": cards_reviewed_today,
        "accuracy_pct": accuracy_pct,
        "current_streak": current_streak,
        "longest_streak": longest_streak,
        "due_today": due_today,
        "mastered": mastered,
        "learning": learning,
        "new_cards": new_cards,
    }


def compute_streaks(db: Session, user_id: str) -> tuple[int, int]:
    """Compute current and longest study streaks in days."""
    reviews = (
        db.query(func.date(ReviewLog.reviewed_at))
        .filter(ReviewLog.user_id == user_id)
        .distinct()
        .order_by(func.date(ReviewLog.reviewed_at).desc())
        .all()
    )

    if not reviews:
        return 0, 0

    dates = sorted(set(r[0] for r in reviews), reverse=True)
    today = date.today()

    # Current streak
    current_streak = 0
    check_date = today
    for d in dates:
        if isinstance(d, str):
            d = date.fromisoformat(d)
        if d == check_date:
            current_streak += 1
            check_date -= timedelta(days=1)
        elif d == check_date + timedelta(days=1):
            continue  # duplicate
        else:
            break

    # Longest streak
    longest_streak = 0
    streak = 0
    sorted_asc = sorted(set(dates))
    for i, d in enumerate(sorted_asc):
        if isinstance(d, str):
            d = date.fromisoformat(d)
            sorted_asc[i] = d
        if i == 0:
            streak = 1
        else:
            prev = sorted_asc[i - 1]
            if isinstance(prev, str):
                prev = date.fromisoformat(prev)
            if (d - prev).days == 1:
                streak += 1
            else:
                streak = 1
        longest_streak = max(longest_streak, streak)

    return current_streak, longest_streak


def get_heatmap_data(db: Session, user_id: str, days: int = 365) -> list[dict]:
    """Generate GitHub-style activity heatmap data."""
    start_date = datetime.utcnow() - timedelta(days=days)

    daily_counts = (
        db.query(
            func.date(ReviewLog.reviewed_at).label("review_date"),
            func.count(ReviewLog.id).label("count"),
        )
        .filter(
            ReviewLog.user_id == user_id,
            ReviewLog.reviewed_at >= start_date,
        )
        .group_by(func.date(ReviewLog.reviewed_at))
        .all()
    )

    count_map = {str(row.review_date): row.count for row in daily_counts}
    max_count = max(count_map.values()) if count_map else 1

    heatmap = []
    current = date.today() - timedelta(days=days)
    end = date.today()

    while current <= end:
        date_str = current.isoformat()
        count = count_map.get(date_str, 0)
        level = 0 if count == 0 else min(4, int((count / max_count) * 4) + 1)
        heatmap.append({"date": date_str, "count": count, "level": level})
        current += timedelta(days=1)

    return heatmap


def get_weak_topics(db: Session, user_id: str, limit: int = 10) -> list[dict]:
    """Identify topics where the user struggles most."""
    user_deck_ids = [d.id for d in db.query(Deck.id).filter(Deck.user_id == user_id).all()]
    if not user_deck_ids:
        return []

    # Get review stats grouped by card topic
    results = (
        db.query(
            Card.topic,
            func.count(ReviewLog.id).label("total_reviews"),
            func.sum(case((ReviewLog.rating == 1, 1), else_=0)).label("again_count"),
        )
        .join(Card, ReviewLog.card_id == Card.id)
        .filter(Card.deck_id.in_(user_deck_ids))
        .group_by(Card.topic)
        .having(func.count(ReviewLog.id) >= 3)
        .all()
    )

    weak = []
    for topic, total, again_count in results:
        accuracy = round(((total - again_count) / total) * 100, 1) if total > 0 else 100
        weak.append({
            "topic": topic,
            "total_reviews": total,
            "incorrect_count": again_count,
            "accuracy_pct": accuracy,
        })

    weak.sort(key=lambda x: x["accuracy_pct"])
    return weak[:limit]


def get_daily_activity(db: Session, user_id: str, days: int = 30) -> list[dict]:
    """Get daily review activity for charts."""
    start_date = datetime.utcnow() - timedelta(days=days)

    daily_data = (
        db.query(
            func.date(ReviewLog.reviewed_at).label("review_date"),
            func.count(ReviewLog.id).label("total"),
            func.sum(case((ReviewLog.rating >= 3, 1), else_=0)).label("correct"),
        )
        .filter(
            ReviewLog.user_id == user_id,
            ReviewLog.reviewed_at >= start_date,
        )
        .group_by(func.date(ReviewLog.reviewed_at))
        .order_by(func.date(ReviewLog.reviewed_at))
        .all()
    )

    data_map = {}
    for row in daily_data:
        d = str(row.review_date)
        total = row.total
        correct = row.correct or 0
        data_map[d] = {
            "date": d,
            "cards_reviewed": total,
            "accuracy_pct": round((correct / total * 100), 1) if total > 0 else 0,
        }

    # Fill in missing days
    result = []
    current = date.today() - timedelta(days=days)
    end = date.today()
    while current <= end:
        d = current.isoformat()
        result.append(data_map.get(d, {"date": d, "cards_reviewed": 0, "accuracy_pct": 0}))
        current += timedelta(days=1)

    return result
