from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.prediction_service import run_price_prediction

router = APIRouter()


class PredictionRequest(BaseModel):
    ticker: str
    horizon: str = "next_period"


@router.get("/predictions")
async def get_predictions():
    return {
        "status": "success",
        "message": "Use POST /api/v1/predictions/run with { ticker } to generate a forecast.",
        "predictions": [],
    }


@router.get("/predictions/{ticker}")
async def get_asset_prediction(ticker: str):
    try:
        return run_price_prediction(ticker)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}") from exc


@router.post("/predictions/run")
async def run_prediction(payload: PredictionRequest):
    try:
        return run_price_prediction(payload.ticker, horizon=payload.horizon)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}") from exc

