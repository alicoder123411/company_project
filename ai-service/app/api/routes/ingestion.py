from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.services.ingestion_service import (
    get_ingestion_capabilities,
    run_ingestion_for_ticker,
)

router = APIRouter()


class IngestionRunRequest(BaseModel):
    ticker: str | None = None


@router.get("/ingestion/status")
async def get_ingestion_status():
    return {
        "status": "success",
        "ingestion_status": "ready",
        "capabilities": get_ingestion_capabilities(),
    }


@router.post("/ingestion/run")
async def run_ingestion(payload: IngestionRunRequest | None = None):
    try:
        ticker = payload.ticker if payload else None
        return await run_ingestion_for_ticker(ticker)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {exc}") from exc

