from datetime import datetime, timezone
from urllib.parse import urlparse
import httpx

from app.core.config import settings
from app.services.market_data_service import fetch_latest_price_summary
from app.services.sentiment_service import analyze_texts


TICKER_SEARCH_QUERIES = {
    "0700.HK": "Tencent stock OR Tencent Holdings",
    "9988.HK": "Alibaba stock OR Alibaba Group",
    "3690.HK": "Meituan stock",
    "9618.HK": "JD.com stock",
    "1810.HK": "Xiaomi stock OR Xiaomi Corporation",
}


def get_ingestion_capabilities() -> dict:
    """Report which ingestion providers are configured (without exposing secrets)."""
    return {
        "apify_configured": bool(settings.APIFY_API_TOKEN),
        "apify_actor_configured": bool(settings.APIFY_ACTOR_ID),
        "news_api_configured": bool(settings.NEWS_API_KEY),
        "market_data_provider": settings.MARKET_DATA_PROVIDER,
    }


async def fetch_newsapi_articles(query: str, page_size: int = 5) -> dict:
    """Fetch financial news articles from NewsAPI.org when NEWS_API_KEY is configured."""
    if not settings.NEWS_API_KEY:
        return {
            "status": "skipped",
            "message": "NEWS_API_KEY is not configured.",
            "articles": [],
        }

    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.get(
            "https://newsapi.org/v2/everything",
            params={
                "q": query,
                "language": "en",
                "sortBy": "publishedAt",
                "pageSize": page_size,
                "apiKey": settings.NEWS_API_KEY,
            },
        )
        response.raise_for_status()
        payload = response.json()

    if payload.get("status") != "ok":
        raise ValueError(payload.get("message") or "NewsAPI returned an error response")

    raw_results = payload.get("articles", [])
    texts_to_score = [
        f"{item.get('title') or ''} {(item.get('description') or '')[:300]}".strip()
        for item in raw_results
    ]
    scored = analyze_texts(texts_to_score) if texts_to_score else []

    articles = []
    for idx, item in enumerate(raw_results):
        url = item.get("url") or ""
        source_obj = item.get("source") or {}
        source_name = (
            source_obj.get("name")
            or (urlparse(url).netloc.replace("www.", "") if url else "NewsAPI")
        )
        sentiment = scored[idx] if idx < len(scored) else {}
        articles.append(
            {
                "external_id": url,
                "title": item.get("title") or "Untitled",
                "url": url,
                "source_name": source_name,
                "author": item.get("author"),
                "published_at": item.get("publishedAt"),
                "summary": (item.get("description") or item.get("content") or "")[:500],
                "sentiment_label": sentiment.get("sentiment_label", "neutral"),
                "confidence": sentiment.get("confidence", 0.5),
                "sentiment_score": sentiment.get("sentiment_score", 0.0),
                "positive_score": sentiment.get("positive_score", 0.0),
                "negative_score": sentiment.get("negative_score", 0.0),
                "neutral_score": sentiment.get("neutral_score", 1.0),
                "model_name": sentiment.get("model_name", settings.MODEL_NAME),
            }
        )

    return {"status": "success", "count": len(articles), "articles": articles}


async def fetch_apify_social_posts(query: str, max_items: int = 10) -> dict:
    """Fetch social media posts via Apify Actor and score them with FinBERT."""
    if not settings.APIFY_API_TOKEN or not settings.APIFY_ACTOR_ID:
        return {
            "status": "skipped",
            "message": "APIFY_API_TOKEN or APIFY_ACTOR_ID is not configured.",
            "posts": [],
        }

    actor_id = settings.APIFY_ACTOR_ID.strip().replace("/", "~")
    url = f"https://api.apify.com/v2/acts/{actor_id}/run-sync-get-dataset-items"

    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            url,
            params={"token": settings.APIFY_API_TOKEN},
            json={"searchTerms": [query], "maxItems": max_items},
        )
        response.raise_for_status()
        raw_items = response.json()

    if not isinstance(raw_items, list):
        raw_items = []

    texts_to_score = []
    normalized_items = []
    for item in raw_items[:max_items]:
        if not isinstance(item, dict):
            continue
        post_text = (
            item.get("full_text")
            or item.get("text")
            or item.get("body")
            or item.get("title")
            or ""
        ).strip()
        if not post_text:
            continue

        texts_to_score.append(post_text[:500])
        normalized_items.append(item)

    scored = analyze_texts(texts_to_score) if texts_to_score else []
    now_iso = datetime.now(timezone.utc).isoformat()

    posts = []
    for idx, item in enumerate(normalized_items):
        sentiment = scored[idx] if idx < len(scored) else {}
        author_obj = item.get("author") if isinstance(item.get("author"), dict) else {}
        ext_id = str(item.get("id") or item.get("url") or f"{idx}-{now_iso}")
        posts.append(
            {
                "platform": item.get("platform") or "apify",
                "external_post_id": ext_id,
                "author_name": (
                    author_obj.get("userName")
                    or item.get("authorName")
                    or item.get("username")
                    or (item.get("author") if isinstance(item.get("author"), str) else None)
                ),
                "post_text": texts_to_score[idx],
                "post_url": item.get("url") or item.get("postUrl"),
                "published_at": item.get("createdAt") or item.get("publishedAt") or now_iso,
                "likes": max(int(item.get("likeCount") or item.get("likes") or 0), 0),
                "reposts": max(int(item.get("retweetCount") or item.get("reposts") or 0), 0),
                "replies": max(int(item.get("replyCount") or item.get("replies") or 0), 0),
                "views": max(int(item.get("viewCount") or item.get("views") or 0), 0),
                "sentiment_label": sentiment.get("sentiment_label", "neutral"),
                "confidence": sentiment.get("confidence", 0.5),
                "positive_score": sentiment.get("positive_score", 0.0),
                "negative_score": sentiment.get("negative_score", 0.0),
                "neutral_score": sentiment.get("neutral_score", 1.0),
                "model_name": sentiment.get("model_name", settings.MODEL_NAME),
            }
        )

    return {"status": "success", "count": len(posts), "posts": posts}


async def run_ingestion_for_ticker(ticker: str | None = None) -> dict:
    """Run available ingestion steps (market data + NewsAPI + Apify social + FinBERT scoring)."""
    target = (ticker or "0700.HK").strip().upper()
    market_summary = fetch_latest_price_summary(target)
    search_query = TICKER_SEARCH_QUERIES.get(target, f"{target} stock financial news")

    news_result = await fetch_newsapi_articles(search_query, page_size=5)
    social_result = await fetch_apify_social_posts(target, max_items=10)

    return {
        "status": "success",
        "ticker": target,
        "market_data": market_summary,
        "news": news_result,
        "social": social_result,
    }
