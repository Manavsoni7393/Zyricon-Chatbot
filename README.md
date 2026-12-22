# Zyricon – Premium AI Chatbot

Zyricon is a modern, premium AI chatbot web application featuring a sleek dark theme with violet accents, glassmorphism UI, and smooth animations.

It combines a beautiful frontend experience with a Python FastAPI backend for message storage and user management.

## Features

- **Premium Dark UI** – Elegant black & violet design with neon glow effects and responsive layout
- **Chat System** – Real-time conversation interface with typing indicators
- **Chat History** – Save, pin, rename, favorite, and delete conversations (Local Storage + SQL)
- **Reminders** – Type “remind me” to automatically save the conversation as a reminder
- **Question Analysis Graph** – Live quality score and estimated token usage visualization
- **Subscription Plans** – Free, Pro, and Business tiers with plan switching
- **Authentication** – Login / Sign-up pages (mock + local session)
- **Export Chat** – Download conversation as text file
- **Settings & Profile** – Theme switcher, response speed control, and user profile
- **Backend Integration** – FastAPI + SQLAlchemy + SQLite for users and chat messages
- **Fallback Mode** – Local rule-based chatbot when the Python backend is offline

## Tech Stack

**Frontend**
- HTML5, CSS3, Vanilla JavaScript
- Local Storage for chat persistence
- Responsive design (desktop + mobile)

**Backend**
- Python FastAPI
- SQLAlchemy ORM
- SQLite database
- CORS-enabled API

## Screenshots
*(Add screenshots of the chat interface, login page, and subscription plans here)*

## Getting Started

1. Clone the repository
2. Run the FastAPI backend (`uvicorn main:app --reload`)
3. Open `index.html` in your browser
