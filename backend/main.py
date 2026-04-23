"""
backend/main.py — FastAPI application for Smart Campus Mentor v3.

Endpoints:
  POST /api/ask          → RAG query
  POST /api/feedback     → thumbs up/down
  POST /api/upload       → upload a new PDF on the fly
  GET  /api/analytics    → dashboard data
  DELETE /api/analytics  → clear analytics log

Run:
  uvicorn backend.main:app --reload --port 8000
  API docs: http://localhost:8000/docs
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config.settings import CORS_ORIGINS, API_HOST, API_PORT
from backend.routers.ask              import router as ask_router
from backend.routers.upload           import router as upload_router
from backend.routers.analytics_router import router as analytics_router

app = FastAPI(
    title       = "Smart Campus Mentor API",
    description = "RAG-powered university assistant (Endee + LangChain + GPT-4o-mini)",
    version     = "3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins     = CORS_ORIGINS,
    allow_credentials = True,
    allow_methods     = ["*"],
    allow_headers     = ["*"],
)

app.include_router(ask_router)
app.include_router(upload_router)
app.include_router(analytics_router)


@app.get("/health")
def health():
    return {"status": "ok", "version": "3.0.0"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host=API_HOST, port=API_PORT, reload=True)
