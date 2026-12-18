import numpy as np
from sklearn.metrics import (
    mean_absolute_error,
    mean_absolute_percentage_error,
    r2_score,
    root_mean_squared_error,
)

from app.core.config import settings
from app.services.feature_service import FEATURE_COLUMNS, build_feature_dataframe
from app.services.market_data_service import fetch_historical_prices
from app.services.prediction_service import _train_model


def evaluate_ticker_model(ticker: str) -> dict:
    """Run chronological 80/20 out-of-sample evaluation with MAE, RMSE, MAPE, R2, and naive baseline."""
    symbol = ticker.strip().upper()
    raw_df = fetch_historical_prices(symbol, period="2y", interval="1d")
    feat_df = build_feature_dataframe(raw_df).dropna(subset=["target_next_close"]).reset_index(drop=True)

    if len(feat_df) < 50:
        raise ValueError(f"Insufficient rows ({len(feat_df)}) for out-of-sample evaluation of {symbol}")

    split_idx = int(len(feat_df) * 0.8)
    train_df = feat_df.iloc[:split_idx]
    test_df = feat_df.iloc[split_idx:]

    model = _train_model(train_df[FEATURE_COLUMNS], train_df["target_next_close"])
    preds = model.predict(test_df[FEATURE_COLUMNS])
    actuals = test_df["target_next_close"].values
    prev_close = test_df["close"].values

    mae = float(mean_absolute_error(actuals, preds))
    rmse = float(root_mean_squared_error(actuals, preds))
    mape = float(mean_absolute_percentage_error(actuals, preds) * 100.0)
    r2 = float(r2_score(actuals, preds))
    dir_acc = float(np.mean((preds >= prev_close) == (actuals >= prev_close)))

    # Baseline: naive persistence (predict next close equals today's close)
    baseline_mae = float(mean_absolute_error(actuals, prev_close))
    baseline_rmse = float(root_mean_squared_error(actuals, prev_close))

    series = [
        {
            "date": ts.strftime("%Y-%m-%d"),
            "actual": round(float(act), 4),
            "predicted": round(float(pred), 4),
        }
        for ts, act, pred in zip(test_df["timestamp"], actuals, preds)
    ]

    return {
        "ticker": symbol,
        "model_name": settings.PREDICTION_MODEL,
        "evaluation_period_start": test_df["timestamp"].iloc[0].isoformat(),
        "evaluation_period_end": test_df["timestamp"].iloc[-1].isoformat(),
        "mae": round(mae, 6),
        "rmse": round(rmse, 6),
        "mape": round(mape, 4),
        "r2": round(r2, 4),
        "directional_accuracy": round(dir_acc, 4),
        "baseline_mae": round(baseline_mae, 6),
        "baseline_rmse": round(baseline_rmse, 6),
        "sample_size": int(len(test_df)),
        "is_out_of_sample": True,
        "series_data": series,
    }
