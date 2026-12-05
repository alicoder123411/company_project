from fastapi import APIRouter, HTTPException

from app.services.evaluation_service import evaluate_ticker_model

router = APIRouter()


@router.get("/evaluation")
async def get_evaluation():
    return {
        "status": "success",
        "message": "Provide a ticker at /api/v1/evaluation/{ticker} to compute out-of-sample metrics.",
        "metrics": {},
    }


@router.get("/evaluation/{ticker}")
async def get_asset_evaluation(ticker: str):
    try:
        return evaluate_ticker_model(ticker)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {exc}") from exc

