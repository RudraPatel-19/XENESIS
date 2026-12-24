from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import os

app = FastAPI(title="Xenesis AI Microservice", version="2.0.0")

class AIQuery(BaseModel) :
    prompt: str
    role: str = "student"

class TournamentInsight(BaseModel) :
    total_registrations: int
    active_games: int

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "xenesis-ai-microservice"}

@app.post("/api/ai/assistant")
def ai_assistant(query: AIQuery):
    prompt_lower = query.prompt.lower()
    if "rule" in prompt_lower:
        response = "Xenesis tournament rules require all participants to check-in 30 minutes prior to match time with their digital ID pass."
    elif "register" in prompt_lower or "game" in prompt_lower:
        response = "You can browse and register for games through the Student Portal under Browse Games."
    elif "schedule" in prompt_lower:
        response = "Match schedules and brackets are available in real-time under the Tournament Schedule and Live Brackets tabs."
    else:
        response = f"Welcome to Xenesis! As a {query.role}, you can manage your registrations, check match schedules, and view live tournament leaderboards."
    return {"response": response, "role": query.role}

@app.post("/api/ai/insights")
def tournament_insights(data: TournamentInsight):
    summary = f"Analyzed {data.total_registrations} total registrations across {data.active_games} active games. Participation rate is robust with high engagement in esports and outdoor categories."
    return {"summary": summary, "recommendations": ["Add backup tournament slots for high-demand games", "Verify payment queues prior to bracket generation"]}
