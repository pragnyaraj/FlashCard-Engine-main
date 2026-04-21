# ⚡ FlashEngine — AI-Powered Flashcard Learning

> Turn any PDF into a smart, practice-ready deck of flashcards in seconds. Powered by AI card generation and FSRS spaced repetition.

![FlashEngine](https://img.shields.io/badge/FlashEngine-v2.0-orange?style=for-the-badge&logo=lightning)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

---

## ✨ What is FlashEngine?

FlashEngine is a full-stack learning platform that takes any PDF — a textbook chapter, class notes, research paper — and converts it into a structured deck of flashcards using a large language model. But the real magic is what happens *after* the cards are created.

Every review session is powered by **FSRS (Free Spaced Repetition Scheduler v4.5)**, a state-of-the-art memory algorithm that schedules each card at the exact moment you're about to forget it. The result: you study less and remember more.

---

## 🎯 Features

| Feature | Description |
|---|---|
| 📄 **PDF → Flashcards** | Drop a PDF, get a full deck of AI-generated cards in under a minute |
| 🧠 **FSRS Algorithm** | Next-generation spaced repetition (better than Anki's SM-2) |
| 🤖 **AI Study Assistant** | Chat with an LLM that knows your flashcard content |
| 📊 **Analytics Dashboard** | Streak tracking, accuracy trends, heatmap, weak topic detection |
| 🗂️ **Deck & Folder System** | Organize cards into decks, group decks into folders |
| ⌨️ **Keyboard Shortcuts** | Space to flip, 1-4 to rate — study without touching the mouse |
| 🌗 **Dark UI** | Clean, minimal dark interface built for long study sessions |

---

## 🏗️ Tech Stack

### Backend
- **FastAPI** — async Python web framework
- **SQLAlchemy** — ORM with SQLite (dev) / PostgreSQL (prod) support
- **FSRS v4.5** — custom spaced repetition implementation
- **Groq (LLaMA 3.3 70B)** — AI card generation and chat assistant
- **PyMuPDF** — PDF text extraction
- **JWT** — stateless authentication with `python-jose`
- **Passlib + bcrypt** — secure password hashing

### Frontend
- **React 18** — component-based UI
- **React Router v7** — client-side routing
- **Zustand** — lightweight global state
- **Framer Motion** — animations
- **Recharts** — analytics charts
- **Tailwind CSS** — utility-first styling
- **Vite** — fast dev server and bundler

---

## 📁 Project Structure

```
FlashEngine/
├── backend/
│   ├── models/              # SQLAlchemy DB models
│   │   ├── user.py
│   │   ├── deck.py
│   │   ├── card.py
│   │   ├── folder.py
│   │   └── review.py
│   ├── schemas/             # Pydantic request/response schemas
│   ├── routes/              # FastAPI route handlers
│   │   ├── auth.py          # signup, login, /me
│   │   ├── decks.py         # CRUD + progress stats
│   │   ├── cards.py         # card ops + AI generation
│   │   ├── study.py         # FSRS review sessions
│   │   ├── analytics.py     # dashboard, heatmap, weak topics
│   │   ├── chat.py          # AI study assistant
│   │   └── folders.py
│   ├── services/            # Business logic
│   │   ├── fsrs.py          # FSRS v4.5 scheduler
│   │   ├── ai_generator.py  # PDF → flashcards via LLM
│   │   ├── ai_chat.py       # Contextual chat assistant
│   │   ├── analytics.py     # Stats computation
│   │   └── difficulty.py    # Card difficulty classifier
│   ├── main.py              # App entry point
│   ├── database.py          # DB connection
│   ├── config.py            # Settings from .env
│   └── requirements.txt
│
├── frontend/
│   └── src/
│       ├── api/             # API client layer
│       │   └── client.js
│       ├── components/      # Reusable UI components
│       │   ├── FlashCard.jsx
│       │   ├── HeatMap.jsx
│       │   ├── ProgressRing.jsx
│       │   ├── Sidebar.jsx
│       │   ├── StudyRating.jsx
│       │   └── Toast.jsx
│       ├── pages/           # App screens
│       │   ├── Dashboard.jsx
│       │   ├── Decks.jsx
│       │   ├── DeckView.jsx
│       │   ├── Study.jsx
│       │   ├── Analytics.jsx
│       │   ├── Chat.jsx
│       │   └── Login.jsx
│       ├── store/
│       │   └── useAuth.js   # Zustand auth store
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- A free **Groq API key** → [console.groq.com](https://console.groq.com)

---

### 1. Clone the repo

```bash
git clone https://github.com/yourusername/flashengine.git
cd flashengine
```

---

### 2. Set up the Backend

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

Create your `.env` file inside `backend/`:

```env
GROQ_API_KEY=your_groq_api_key_here
DATABASE_URL=sqlite:///./flashcard_engine.db
JWT_SECRET=your_super_secret_key_change_this
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440
```

Start the backend:

```bash
python -m uvicorn main:app --reload
```

The API will be live at **http://localhost:8000**. Visit **http://localhost:8000/docs** for the interactive API explorer.

---

### 3. Set up the Frontend

```bash
cd frontend

# Install dependencies
npm install
```

Create your `.env` file inside `frontend/`:

```env
VITE_API_URL=http://localhost:8000
```

Start the dev server:

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🧠 How FSRS Works

FlashEngine implements **FSRS v4.5**, a modern spaced repetition algorithm based on the **DSR model** (Difficulty, Stability, Retrievability).

After every card review you rate yourself on a 4-point scale:

| Rating | Meaning | What happens |
|---|---|---|
| **1 — Again** | Complete blank | Card resets, shown again soon |
| **2 — Hard** | Remembered with difficulty | Short interval, stability barely grows |
| **3 — Good** | Recalled correctly | Normal interval increase |
| **4 — Easy** | Too easy | Long interval, stability jumps |

The algorithm models your **memory stability** (how long the memory lasts) and **retrievability** (probability you can recall it right now), and schedules the next review at the optimal moment — just before forgetting.

---

## 🤖 AI Card Generation

When you upload a PDF, FlashEngine:

1. Extracts all text using **PyMuPDF**
2. Splits the text into overlapping chunks of 4,000 characters
3. Sends each chunk to **LLaMA 3.3 70B** via Groq with a prompt that generates cards across 5 cognitive levels:
   - Core definitions
   - Conceptual relationships
   - Edge cases
   - Worked examples
   - Common misconceptions
4. Parses and deduplicates up to **100 cards** per PDF
5. Saves them to your deck, ready to study immediately

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` / `Enter` | Flip card |
| `1` | Rate: Again |
| `2` | Rate: Hard |
| `3` | Rate: Good |
| `4` | Rate: Easy |

---

## 📊 Analytics

The analytics dashboard tracks:

- **Study streak** — consecutive days studied
- **Accuracy** — % of cards rated Good or Easy over 30 days
- **Activity heatmap** — GitHub-style grid of daily reviews
- **Cards reviewed today** — daily progress
- **Weak topics** — topics with lowest accuracy, sorted for targeted review
- **Daily charts** — cards reviewed and accuracy trend over 30 days

---

## 🗄️ Database

FlashEngine uses **SQLite by default** — zero setup, works immediately. To switch to PostgreSQL for production:

1. Create a database: `CREATE DATABASE flashcard_engine;`
2. Update your `.env`:
```env
DATABASE_URL=postgresql://user:password@localhost:5432/flashcard_engine
```
3. Install the driver: `pip install psycopg2-binary`
4. Restart the backend — tables are auto-created on startup.

---

## 🔒 Authentication

- Passwords are hashed with **bcrypt**
- Sessions use **JWT tokens** (24-hour expiry by default)
- Tokens are stored in `localStorage` and sent as `Bearer` headers
- All deck/card/study routes are protected — users only see their own data

---

## 🛠️ API Reference

The full interactive API docs are available at **http://localhost:8000/docs** when the backend is running.

Key endpoints:

```
POST   /api/auth/signup          Register new user
POST   /api/auth/login           Get JWT token
GET    /api/decks                List all decks with progress
POST   /api/cards/generate       Upload PDF → generate cards
GET    /api/study/due/:deckId    Get cards due for review
POST   /api/study/review         Submit a card rating
GET    /api/analytics/dashboard  Dashboard stats
GET    /api/analytics/heatmap    Activity heatmap data
POST   /api/chat                 AI study assistant
```

---

## 🚢 Deployment

### Backend (Render / Railway)

1. Push your `backend/` folder to GitHub
2. Create a new **Web Service** on Render
3. Set build command: `pip install -r requirements.txt`
4. Set start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add your environment variables in the Render dashboard

### Frontend (Vercel / Netlify)

1. Push your `frontend/` folder to GitHub
2. Import to **Vercel**, set framework to **Vite**
3. Add environment variable: `VITE_API_URL=https://your-backend.onrender.com`
4. Deploy

---

## 🤝 Contributing

Contributions are welcome! Feel free to open issues or pull requests for:

- New card types (cloze deletion, image cards)
- More export formats (Anki `.apkg`, CSV)
- Mobile app (React Native)
- Collaborative decks
- Better PDF parsing for tables and diagrams

---

## 📄 License

MIT — do whatever you want with it. A ⭐ on GitHub is appreciated if this helped you!

---

## 🙏 Acknowledgements

- [open-spaced-repetition/fsrs4.5](https://github.com/open-spaced-repetition/fsrs4.5) — the FSRS algorithm
- [Groq](https://groq.com) — blazing fast LLM inference
- [PyMuPDF](https://pymupdf.readthedocs.io) — PDF processing
- [Anki](https://apps.ankiweb.net) — the original inspiration

---

<div align="center">
  <strong>Built for learners, by a learner. ⚡</strong>
</div>
