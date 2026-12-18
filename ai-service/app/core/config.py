import os
from pathlib import Path

from dotenv import load_dotenv


# AI service root directory
BASE_DIR = Path(__file__).resolve().parents[2]

# Load environment variables
load_dotenv(BASE_DIR / ".env")


class Settings:

    # Application information
    PROJECT_NAME = "HengSeng Sentiment Price Prediction Agent"
    VERSION = "1.0.0"

    # API configuration
    API_PREFIX = "/api/v1"

    HOST = os.getenv("HOST", "127.0.0.1")
    PORT = int(os.getenv("PORT", "8000"))

    # External API credentials
    APIFY_API_TOKEN = os.getenv("APIFY_API_TOKEN")
    APIFY_ACTOR_ID = os.getenv("APIFY_ACTOR_ID")
    APIFY_ACTOR_ID_TWITTER = os.getenv("APIFY_ACTOR_ID_TWITTER") or os.getenv("APIFY_ACTOR_ID")
    APIFY_ACTOR_ID_REDDIT = os.getenv("APIFY_ACTOR_ID_REDDIT")
    EXA_API_KEY = os.getenv("EXA_API_KEY")
    NEWS_API_KEY = os.getenv("NEWS_API_KEY") or os.getenv("EXA_API_KEY")

    # Exchange configuration
    EXCHANGE = os.getenv("EXCHANGE", "HKEX")

    # Market data configuration
    MARKET_DATA_PROVIDER = os.getenv("MARKET_DATA_PROVIDER", "yfinance")

    # Model configuration
    MODEL_NAME = os.getenv("MODEL_NAME", "ProsusAI/finbert")
    PREDICTION_MODEL = os.getenv("PREDICTION_MODEL", "XGBoost")

    # Timezone
    TIMEZONE = "UTC"

    # CORS
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    # Data & model directories
    DATA_DIR = BASE_DIR / "data"
    RAW_DATA_DIR = DATA_DIR / "raw"
    PROCESSED_DATA_DIR = DATA_DIR / "processed"
    REPORTS_DIR = DATA_DIR / "reports"
    MODELS_DIR = DATA_DIR / "models"


settings = Settings()

for directory in [
    settings.DATA_DIR,
    settings.RAW_DATA_DIR,
    settings.PROCESSED_DATA_DIR,
    settings.REPORTS_DIR,
    settings.MODELS_DIR,
]:
    directory.mkdir(parents=True, exist_ok=True)
