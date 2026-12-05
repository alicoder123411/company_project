import numpy as np
import pandas as pd


FEATURE_COLUMNS = [
    "close",
    "daily_return",
    "price_change",
    "volume_log",
    "ma_7",
    "ma_14",
    "ma_30",
    "volatility_7",
    "rsi_14",
    "high_low_spread",
]


def _compute_rsi(series: pd.Series, period: int = 14) -> pd.Series:
    delta = series.diff()
    gain = delta.clip(lower=0).rolling(window=period, min_periods=period).mean()
    loss = (-delta.clip(upper=0)).rolling(window=period, min_periods=period).mean()
    rs = gain / loss.replace(0, np.nan)
    rsi = 100 - (100 / (1 + rs))
    return rsi.fillna(50.0)


def build_feature_dataframe(price_df: pd.DataFrame) -> pd.DataFrame:
    """Engineer technical and target features from OHLCV price history."""
    df = price_df.copy()
    df["daily_return"] = df["close"].pct_change()
    df["price_change"] = df["close"].diff()
    df["volume_log"] = np.log1p(df["volume"].clip(lower=0))
    df["ma_7"] = df["close"].rolling(window=7).mean()
    df["ma_14"] = df["close"].rolling(window=14).mean()
    df["ma_30"] = df["close"].rolling(window=30).mean()
    df["volatility_7"] = df["daily_return"].rolling(window=7).std()
    df["rsi_14"] = _compute_rsi(df["close"], period=14)
    df["high_low_spread"] = (df["high"] - df["low"]) / df["close"].replace(0, np.nan)
    df["target_next_close"] = df["close"].shift(-1)

    return df.dropna(subset=FEATURE_COLUMNS).reset_index(drop=True)
