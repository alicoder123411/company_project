from typing import List
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.sentiment_service import analyze_texts

router = APIRouter()


class SentimentAnalyzeRequest(BaseModel):
    texts: List[str]


@router.get("/sentiment")
async def get_all_sentiment():
    return {
        "status": "success",
        "message": "Use POST /api/v1/sentiment/analyze with { texts: [...] } for FinBERT scoring.",
        "data": [],
    }


@router.get("/sentiment/{ticker}")
async def get_asset_sentiment(ticker: str):
    return {
        "status": "success",
        "ticker": ticker.upper(),
        "message": "Submit texts to POST /api/v1/sentiment/analyze to score asset mentions.",
    }


@router.post("/sentiment/analyze")
async def analyze_sentiment(payload: SentimentAnalyzeRequest):
    try:
        results = analyze_texts(payload.texts)
        return {"status": "success", "count": len(results), "results": results}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Sentiment analysis failed: {exc}") from exc
