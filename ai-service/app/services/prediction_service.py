from datetime import datetime, timezone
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


def run_price_prediction(ticker: str, horizon: str = "next_period") -> dict:
    """Train an XGBoost regressor on recent market features and predict next close price."""
    symbol = ticker.strip().upper()
    raw_df = fetch_historical_prices(symbol, period="2y", interval="1d")
    feat_df = build_feature_dataframe(raw_df)

    train_df = feat_df.dropna(subset=["target_next_close"]).copy()
    if len(train_df) < 40:
        raise ValueError(f"Insufficient historical rows ({len(train_df)}) to train model for {symbol}")

    split_idx = max(int(len(train_df) * 0.8), 30)
    X_train = train_df[FEATURE_COLUMNS].iloc[:split_idx]
    y_train = train_df["target_next_close"].iloc[:split_idx]
    X_val = train_df[FEATURE_COLUMNS].iloc[split_idx:]
    y_val = train_df["target_next_close"].iloc[split_idx:]

    model = _train_model(X_train, y_train)

    # Estimate confidence from out-of-sample directional accuracy on validation slice
    confidence = 0.5
    if len(X_val) > 0:
        val_preds = model.predict(X_val)
        prev_close = X_val["close"].values
        pred_dir = val_preds >= prev_close
        actual_dir = y_val.values >= prev_close
        confidence = round(float(np.mean(pred_dir == actual_dir)), 4)

    # Retrain on all labeled rows before predicting the latest unlabelled step
    full_model = _train_model(train_df[FEATURE_COLUMNS], train_df["target_next_close"])
    latest_row = feat_df.iloc[[-1]]
    current_price = float(latest_row["close"].iloc[0])
    predicted_price = float(full_model.predict(latest_row[FEATURE_COLUMNS])[0])

    change_pct = ((predicted_price - current_price) / current_price) * 100.0 if current_price else 0.0
    if change_pct > 0.1:
        direction = "UP"
    elif change_pct < -0.1:
        direction = "DOWN"
    else:
        direction = "NEUTRAL"

    recent_20 = raw_df.tail(20)
    support_level = round(float(recent_20["low"].min()), 4)
    resistance_level = round(float(recent_20["high"].max()), 4)

    return {
        "ticker": symbol,
        "current_price": round(current_price, 4),
        "predicted_price": round(predicted_price, 4),
        "predicted_direction": direction,
        "predicted_change_pct": round(change_pct, 4),
        "confidence_score": confidence,
        "support_level": support_level,
        "resistance_level": resistance_level,
        "model_name": settings.PREDICTION_MODEL,
        "model_version": settings.VERSION,
        "horizon": horizon,
        "predicted_at": datetime.now(timezone.utc).isoformat(),
        "training_samples": int(len(train_df)),
    }
