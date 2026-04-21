"""
FSRS (Free Spaced Repetition Scheduler) v4.5 Implementation
Based on: https://github.com/open-spaced-repetition/fsrs4.5

States: New(0), Learning(1), Review(2), Relearning(3)
Ratings: Again(1), Hard(2), Good(3), Easy(4)
"""

import math
from datetime import datetime, timedelta
from dataclasses import dataclass
from typing import Optional


# Default FSRS parameters (w0..w16)
FSRS_PARAMS = [
    0.4,    # w0  - initial stability for Again
    0.6,    # w1  - initial stability for Hard
    2.4,    # w2  - initial stability for Good
    5.8,    # w3  - initial stability for Easy
    4.93,   # w4  - difficulty mean reversion speed
    0.94,   # w5  - difficulty mean reversion target
    0.86,   # w6  - difficulty multiplier for Again
    0.01,   # w7  - difficulty offset
    1.49,   # w8  - stability multiplier base
    0.14,   # w9  - stability exponent for difficulty
    0.94,   # w10 - stability exponent for stability
    2.18,   # w11 - stability exponent for retrievability
    0.05,   # w12 - hard penalty on stability
    0.34,   # w13 - easy bonus on stability
    1.26,   # w14 - stability after lapse base
    0.29,   # w15 - stability after lapse exponent for difficulty
    2.61,   # w16 - stability after lapse exponent for stability
]

# Card states
NEW = 0
LEARNING = 1
REVIEW = 2
RELEARNING = 3

# Ratings
AGAIN = 1
HARD = 2
GOOD = 3
EASY = 4


@dataclass
class CardState:
    difficulty: float = 0.3
    stability: float = 0.0
    state: int = NEW
    reps: int = 0
    lapses: int = 0
    elapsed_days: int = 0
    scheduled_days: int = 0
    due: Optional[datetime] = None
    last_review: Optional[datetime] = None


@dataclass
class ScheduleResult:
    difficulty: float
    stability: float
    state: int
    reps: int
    lapses: int
    elapsed_days: int
    scheduled_days: int
    due: datetime


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def initial_difficulty(rating: int) -> float:
    """Calculate initial difficulty for a new card based on first rating."""
    w = FSRS_PARAMS
    d = w[4] - (rating - 3) * w[5]
    return clamp(d, 1.0, 10.0)


def initial_stability(rating: int) -> float:
    """Calculate initial stability for a new card based on first rating."""
    w = FSRS_PARAMS
    return max(w[rating - 1], 0.1)


def next_difficulty(d: float, rating: int) -> float:
    """Update difficulty after a review."""
    w = FSRS_PARAMS
    d_new = d - w[6] * (rating - 3)
    # Mean reversion
    d_mean = w[4] + (1 - w[4] / 10.0) * (d_new - w[4])
    return clamp(d_mean, 1.0, 10.0)


def retrievability(elapsed_days: int, stability: float) -> float:
    """Calculate the probability of recall (retrievability) using the forgetting curve."""
    if stability <= 0:
        return 0.0
    return math.pow(1.0 + elapsed_days / (9.0 * stability), -1.0)


def next_stability_recall(d: float, s: float, r: float, rating: int) -> float:
    """Calculate new stability after a successful recall (rating >= 2)."""
    w = FSRS_PARAMS
    hard_penalty = w[12] if rating == HARD else 1.0
    easy_bonus = w[13] if rating == EASY else 1.0

    new_s = s * (
        1.0 +
        math.exp(w[8]) *
        (11.0 - d) *
        math.pow(s, -w[9]) *
        (math.exp((1.0 - r) * w[10]) - 1.0) *
        hard_penalty *
        easy_bonus
    )
    return max(new_s, 0.1)


def next_stability_forget(d: float, s: float, r: float) -> float:
    """Calculate new stability after a lapse (Again rating)."""
    w = FSRS_PARAMS
    new_s = (
        w[14] *
        math.pow(d, -w[15]) *
        (math.pow(s + 1.0, w[16]) - 1.0) *
        math.exp((1.0 - r) * w[11])
    )
    return clamp(new_s, 0.1, s)


def next_interval(stability: float, desired_retention: float = 0.9) -> int:
    """Calculate the next interval in days from stability and desired retention."""
    if stability <= 0:
        return 1
    interval = 9.0 * stability * (1.0 / desired_retention - 1.0)
    return max(1, round(interval))


def schedule_card(card: CardState, rating: int, now: Optional[datetime] = None) -> ScheduleResult:
    """
    Main FSRS scheduling function.
    Takes current card state + user rating, returns the new scheduled state.
    """
    if now is None:
        now = datetime.utcnow()

    elapsed = 0
    if card.last_review:
        elapsed = max(0, (now - card.last_review).days)

    d = card.difficulty
    s = card.stability
    state = card.state
    reps = card.reps
    lapses = card.lapses

    if state == NEW:
        # First review of a new card
        d = initial_difficulty(rating)
        s = initial_stability(rating)

        if rating == AGAIN:
            new_state = LEARNING
            interval = 1
            lapses += 1
        elif rating == HARD:
            new_state = LEARNING
            interval = 1
        elif rating == GOOD:
            new_state = REVIEW
            interval = next_interval(s)
        else:  # EASY
            new_state = REVIEW
            interval = next_interval(s)

        reps = 1

    elif state == LEARNING or state == RELEARNING:
        d = next_difficulty(d, rating)

        if rating == AGAIN:
            s = initial_stability(rating)
            new_state = state  # Stay in learning/relearning
            interval = 1
            lapses += 1 if state == RELEARNING else 0
        elif rating == HARD:
            s = initial_stability(rating)
            new_state = state
            interval = 1
        elif rating == GOOD:
            s = initial_stability(rating)
            new_state = REVIEW
            interval = next_interval(s)
        else:  # EASY
            s = initial_stability(rating)
            new_state = REVIEW
            interval = next_interval(s)

        reps += 1

    else:  # REVIEW
        r = retrievability(elapsed, s)
        d = next_difficulty(d, rating)

        if rating == AGAIN:
            s = next_stability_forget(d, s, r)
            new_state = RELEARNING
            interval = 1
            lapses += 1
        elif rating == HARD:
            s = next_stability_recall(d, s, r, HARD)
            new_state = REVIEW
            interval = next_interval(s)
        elif rating == GOOD:
            s = next_stability_recall(d, s, r, GOOD)
            new_state = REVIEW
            interval = next_interval(s)
        else:  # EASY
            s = next_stability_recall(d, s, r, EASY)
            new_state = REVIEW
            interval = next_interval(s)

        reps += 1

    due = now + timedelta(days=interval)

    return ScheduleResult(
        difficulty=round(d, 4),
        stability=round(s, 4),
        state=new_state,
        reps=reps,
        lapses=lapses,
        elapsed_days=elapsed,
        scheduled_days=interval,
        due=due,
    )
