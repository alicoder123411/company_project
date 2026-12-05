from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes import (
    assets,
    evaluation,
    health,
    ingestion,
    prediction,
    sentiment,
)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI-powered financial sentiment and price prediction service",
    version=settings.VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix=settings.API_PREFIX, tags=["Health"])
app.include_router(assets.router, prefix=settings.API_PREFIX, tags=["Assets"])
app.include_router(ingestion.router, prefix=settings.API_PREFIX, tags=["Ingestion"])
app.include_router(sentiment.router, prefix=settings.API_PREFIX, tags=["Sentiment"])
app.include_router(prediction.router, prefix=settings.API_PREFIX, tags=["Predictions"])
app.include_router(evaluation.router, prefix=settings.API_PREFIX, tags=["Evaluation"])


@app.get("/")
async def root():
    return {
        "status": "success",
        "message": "Welcome to HengSeng Sentiment Prediction AI Service",
        "version": settings.VERSION,
    }
