from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel

from database import Base, engine, SessionLocal
import models


# Create database tables
Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="AI Chatbot API"
)


# Allow your frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Database connection
def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


# -------------------------
# Request Models
# -------------------------

class ChatRequest(BaseModel):
    message: str
    user_id: int | None = None


class UserCreate(BaseModel):
    username: str
    subscription_plan: str = "Free"


# -------------------------
# Routes
# -------------------------


@app.get("/")
def home():

    return {
        "message": "AI Chatbot Backend is running"
    }


# Create User
@app.post("/users")
def create_user(
    user: UserCreate,
    db: Session = Depends(get_db)
):

    new_user = models.User(
        username=user.username,
        subscription_plan=user.subscription_plan
    )

    db.add(new_user)

    db.commit()

    db.refresh(new_user)

    return {
        "id": new_user.id,
        "username": new_user.username,
        "subscription_plan": new_user.subscription_plan
    }


# Chat Endpoint
@app.post("/chat")
def chat(
    request: ChatRequest,
    db: Session = Depends(get_db)
):

    user_message = request.message


    # -------------------------
    # SAVE USER MESSAGE
    # -------------------------

    new_user_message = models.ChatMessage(
        user_id=request.user_id,
        role="user",
        message=user_message
    )

    db.add(new_user_message)

    db.commit()


    # -------------------------
    # CHATBOT LOGIC
    # -------------------------

    bot_response = generate_response(
        user_message
    )


    # -------------------------
    # SAVE BOT RESPONSE
    # -------------------------

    new_bot_message = models.ChatMessage(
        user_id=request.user_id,
        role="assistant",
        message=bot_response
    )

    db.add(new_bot_message)

    db.commit()


    return {
        "response": bot_response
    }


# Basic chatbot logic
def generate_response(message: str):

    message = message.lower()

    if "hello" in message or "hi" in message:
        return "Hello! How can I help you today?"

    elif "python" in message:
        return "Python is a powerful programming language."

    elif "sql" in message:
        return "SQL is used to store, manage, and retrieve data from databases."

    elif "subscription" in message or "plan" in message:
        return "You can check your current subscription plan in your account."

    else:
        return "I understand your message. AI integration will be added here later."