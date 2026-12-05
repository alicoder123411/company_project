from datetime import datetime, timezone
import pandas as pd
import yfinance as yf


def fetch_historical_prices(ticker: str, period: str = "1y", interval: str = "1d") -> pd.DataFrame:
    """Fetch historical OHLCV market data for an HKEX ticker using yfinance."""
    symbol = ticker.strip().upper()
    yf_ticker = yf.Ticker(symbol)
    df = yf_ticker.history(period=period, interval=interval, auto_adjust=False)

    if df is None or df.empty:
        raise ValueError(f"No market data returned by yfinance for {symbol}")

    df = df.reset_index()
    date_col = "Date" if "Date" in df.columns else "Datetime"
    df = df.rename(
        columns={
            date_col: "timestamp",
            "Open": "open",
            "High": "high",
            "Low": "low",
            "Close": "close",
            "Volume": "volume",
        }
    )

    df["timestamp"] = pd.to_datetime(df["timestamp"], utc=True)
    df = df[["timestamp", "open", "high", "low", "close", "volume"]].dropna()
    df = df.sort_values("timestamp").reset_index(drop=True)
    return df


def fetch_latest_price_summary(ticker: str) -> dict:
    """Return latest observed market price and recent support/resistance levels."""
    df = fetch_historical_prices(ticker, period="3mo", interval="1d")
    latest = df.iloc[-1]
    recent_20 = df.tail(20)

    return {
        "ticker": ticker.strip().upper(),
        "current_price": round(float(latest["close"]), 4),
        "support_level": round(float(recent_20["low"].min()), 4),
        "resistance_level": round(float(recent_20["high"].max()), 4),
        "observed_at": latest["timestamp"].astimezone(timezone.utc).isoformat(),
    }
