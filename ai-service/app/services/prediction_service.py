import json
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
from xgboost import XGBRegressor

from app.core.config import settings
from app.services.feature_service import FEATURE_COLUMNS, build_feature_dataframe
from app.services.market_data_service import fetch_historical_prices


def _train_model(X_train, y_train) -> XGBRegressor:
    model = XGBRegressor(
        n_estimators=150,
        max_depth=4,
        learning_rate=0.05,
        subsample=0.85,
        colsample_bytree=0.85,
        random_state=42,
        objective="reg:squarederror",
    )
    model.fit(X_train, y_train)
    return model


def _artifact_paths(symbol: str) -> tuple[Path, Path]:
    safe_name = symbol.replace(".", "_")
    return (
        settings.MODELS_DIR / f"{safe_name}_xgb.json",
        settings.MODELS_DIR / f"{safe_name}_meta.json",
    )


def _save_artifacts(symbol: str, model: XGBRegressor, metadata: dict) -> None:
    model_path, meta_path = _artifact_paths(symbol)
    model.save_model(model_path)
    meta_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")


def _load_artifacts(symbol: str) -> tuple[XGBRegressor, dict] | tuple[None, None]:
    model_path, meta_path = _artifact_paths(symbol)
    if not model_path.exists() or not meta_path.exists():
        return None, None
    model = XGBRegressor()
    model.load_model(model_path)
    metadata = json.loads(meta_path.read_text(encoding="utf-8"))
    return model, metadata


def run_price_prediction(ticker: str, horizon: str = "next_period", force_retrain: bool = False) -> dict:
    """Load saved XGBoost weights (or train & persist if missing) and predict n+1 close price."""
    symbol = ticker.strip().upper()
    raw_df = fetch_historical_prices(symbol, period="2y", interval="1d")
    feat_df = build_feature_dataframe(raw_df)

    train_df = feat_df.dropna(subset=["target_next_close"]).copy()
    if len(train_df) < 40:
        raise ValueError(f"Insufficient historical rows ({len(train_df)}) to train model for {symbol}")

    loaded_model, loaded_meta = (None, None) if force_retrain else _load_artifacts(symbol)

    if loaded_model is not None and loaded_meta is not None:
        full_model = loaded_model
        confidence = float(loaded_meta.get("confidence_score", 0.5))
        training_samples = int(loaded_meta.get("training_samples", len(train_df)))
        loaded_from_artifact = True
    else:
        split_idx = max(int(len(train_df) * 0.8), 30)
        X_train = train_df[FEATURE_COLUMNS].iloc[:split_idx]
        y_train = train_df["target_next_close"].iloc[:split_idx]
        X_val = train_df[FEATURE_COLUMNS].iloc[split_idx:]
        y_val = train_df["target_next_close"].iloc[split_idx:]

        val_model = _train_model(X_train, y_train)
        confidence = 0.5
        if len(X_val) > 0:
            val_preds = val_model.predict(X_val)
            prev_close = X_val["close"].values
            confidence = round(float(np.mean((val_preds >= prev_close) == (y_val.values >= prev_close))), 4)

        full_model = _train_model(train_df[FEATURE_COLUMNS], train_df["target_next_close"])
        training_samples = int(len(train_df))
        loaded_from_artifact = False
        _save_artifacts(
            symbol,
            full_model,
            {
                "ticker": symbol,
                "model_name": settings.PREDICTION_MODEL,
                "model_version": settings.VERSION,
                "feature_columns": FEATURE_COLUMNS,
                "confidence_score": confidence,
                "training_samples": training_samples,
                "trained_at": datetime.now(timezone.utc).isoformat(),
            },
        )

    latest_row = feat_df.iloc[[-1]]
    current_price = float(latest_row["close"].iloc[0])
    predicted_price = float(full_model.predict(latest_row[FEATURE_COLUMNS])[0])

    change_pct = ((predicted_price - current_price) / current_price) * 100.0 if current_price else 0.0
    if change_pct > 0.1:
        direction = "UP"
        position = "LONG"
    elif change_pct < -0.1:
        direction = "DOWN"
        position = "SHORT"
    else:
        direction = "NEUTRAL"
        position = "HOLD"

    recent_20 = raw_df.tail(20)
    support_level = round(float(recent_20["low"].min()), 4)
    resistance_level = round(float(recent_20["high"].max()), 4)

    return {
        "ticker": symbol,
        "current_price": round(current_price, 4),
        "predicted_price": round(predicted_price, 4),
        "predicted_direction": direction,
        "position": position,
        "predicted_change_pct": round(change_pct, 4),
        "confidence_score": confidence,
        "support_level": support_level,
        "resistance_level": resistance_level,
        "model_name": settings.PREDICTION_MODEL,
        "model_version": settings.VERSION,
        "horizon": horizon,
        "predicted_at": datetime.now(timezone.utc).isoformat(),
        "training_samples": training_samples,
        "loaded_from_artifact": loaded_from_artifact,
    }
