from fastapi import APIRouter, HTTPException

router = APIRouter()
ASSETS = [
    {"ticker": "0700.HK", "asset_name": "Tencent Holdings", "exchange": "HKEX"},
    {"ticker": "9988.HK", "asset_name": "Alibaba Group", "exchange": "HKEX"},
    {"ticker": "3690.HK", "asset_name": "Meituan", "exchange": "HKEX"},
    {"ticker": "9618.HK", "asset_name": "JD.com", "exchange": "HKEX"},
    {"ticker": "1810.HK", "asset_name": "Xiaomi Corporation", "exchange": "HKEX"},
]


@router.get("/assets")
async def get_assets():
    return {
        "status": "success",
        "total_assets": len(ASSETS),
        "assets": ASSETS,
    }


@router.get("/assets/{ticker}")
async def get_asset(ticker: str):
    symbol = ticker.upper()
    for asset in ASSETS:
        if asset["ticker"] == symbol:
            return {"status": "success", "asset": asset}

    raise HTTPException(status_code=404, detail=f"Asset {symbol} not found.")
