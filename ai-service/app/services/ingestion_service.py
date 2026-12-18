from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse
import asyncio
import httpx

from app.core.config import settings
from app.services.market_data_service import fetch_latest_price_summary
from app.services.sentiment_service import analyze_texts


TICKER_SEARCH_QUERIES = {
    "0700.HK": "Tencent Holdings 0700.HK",
    "9988.HK": "Alibaba Group 9988.HK",
    "3690.HK": "Meituan 3690.HK",
    "9618.HK": "JD.com 9618.HK",
    "1810.HK": "Xiaomi Corporation 1810.HK",
}

LOOKBACK_DAYS = 10


def _to_utc_iso(value: str | None) -> str:
    """Parse any timestamp string to UTC ISO-8601 format; fallback to current UTC."""
    if not value:
        return datetime.now(timezone.utc).isoformat()
    try:
        dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc).isoformat()
    except ValueError:
        return datetime.now(timezone.utc).isoformat()


def _within_lookback(iso_str: str, days: int = LOOKBACK_DAYS) -> bool:
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        return dt >= cutoff
    except ValueError:
        return True


def get_ingestion_capabilities() -> dict:
    """Report which ingestion providers are configured (without exposing secrets)."""
    return {
        "apify_configured": bool(settings.APIFY_API_TOKEN),
        "apify_twitter_actor_configured": bool(settings.APIFY_ACTOR_ID_TWITTER),
        "apify_reddit_actor_configured": bool(settings.APIFY_ACTOR_ID_REDDIT),
        "exa_configured": bool(settings.EXA_API_KEY),
        "news_api_configured": bool(settings.NEWS_API_KEY),
        "market_data_provider": settings.MARKET_DATA_PROVIDER,
    }


async def _post_with_retry(client: httpx.AsyncClient, url: str, retries: int = 2, **kwargs) -> httpx.Response:
    last_exc = None
    for attempt in range(retries + 1):
        try:
            resp = await client.post(url, **kwargs)
            resp.raise_for_status()
            return resp
        except (httpx.TimeoutException, httpx.HTTPStatusError) as exc:
            last_exc = exc
            if isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code < 500:
                raise
            if attempt < retries:
                await asyncio.sleep(1.0 * (attempt + 1))
    raise last_exc


async def fetch_exa_news(query: str, num_results: int = 5) -> dict:
    """Fetch financial news from Exa.com covering the last 10 days (UTC) and score with FinBERT."""
    if not settings.EXA_API_KEY:
        return {"status": "skipped", "provider": "exa", "message": "EXA_API_KEY not configured.", "articles": []}

    start_date = (datetime.now(timezone.utc) - timedelta(days=LOOKBACK_DAYS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await _post_with_retry(
            client,
            "https://api.exa.ai/search",
            headers={"x-api-key": settings.EXA_API_KEY, "Content-Type": "application/json"},
            json={
                "query": f"{query} financial news stock",
                "numResults": num_results,
                "startPublishedDate": start_date,
                "type": "auto",
                "contents": {"text": {"maxCharacters": 500}},
            },
        )
        payload = response.json()

    raw_results = payload.get("results", [])
    texts_to_score = [
        f"{item.get('title') or ''} {(item.get('text') or '')[:300]}".strip()
        for item in raw_results
    ]
    scored = analyze_texts(texts_to_score) if texts_to_score else []

    articles = []
    for idx, item in enumerate(raw_results):
        url = item.get("url") or ""
        source_name = urlparse(url).netloc.replace("www.", "") if url else "Exa"
        sentiment = scored[idx] if idx < len(scored) else {}
        articles.append(
            {
                "external_id": item.get("id") or url,
                "title": item.get("title") or "Untitled",
                "url": url,
                "source_name": source_name or "Exa",
                "author": item.get("author"),
                "published_at": _to_utc_iso(item.get("publishedDate")),
                "summary": (item.get("text") or "")[:500],
                "sentiment_label": sentiment.get("sentiment_label", "neutral"),
                "confidence": sentiment.get("confidence", 0.5),
                "sentiment_score": sentiment.get("sentiment_score", 0.0),
                "positive_score": sentiment.get("positive_score", 0.0),
                "negative_score": sentiment.get("negative_score", 0.0),
                "neutral_score": sentiment.get("neutral_score", 1.0),
                "model_name": sentiment.get("model_name", settings.MODEL_NAME),
            }
        )
    return {"status": "success", "provider": "exa", "count": len(articles), "articles": articles}


async def fetch_newsapi_articles(query: str, page_size: int = 5) -> dict:
    """Optional NewsAPI.org fallback when NEWS_API_KEY is configured."""
    if not settings.NEWS_API_KEY:
        return {"status": "skipped", "provider": "newsapi", "message": "NEWS_API_KEY not configured.", "articles": []}

    from_date = (datetime.now(timezone.utc) - timedelta(days=LOOKBACK_DAYS)).strftime("%Y-%m-%d")
    async with httpx.AsyncClient(timeout=20.0) as client:
        response = await client.get(
            "https://newsapi.org/v2/everything",
            params={
                "q": query,
                "from": from_date,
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
        source_name = source_obj.get("name") or (urlparse(url).netloc.replace("www.", "") if url else "NewsAPI")
        sentiment = scored[idx] if idx < len(scored) else {}
        articles.append(
            {
                "external_id": url,
                "title": item.get("title") or "Untitled",
                "url": url,
                "source_name": source_name,
                "author": item.get("author"),
                "published_at": _to_utc_iso(item.get("publishedAt")),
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
    return {"status": "success", "provider": "newsapi", "count": len(articles), "articles": articles}


async def _fetch_apify_actor(platform: str, actor_id: str | None, query: str, max_items: int = 10) -> list[dict]:
    """Run a single Apify Actor with 10-day UTC window, normalize fields, and score with FinBERT."""
    if not settings.APIFY_API_TOKEN or not actor_id:
        return []

    clean_actor = actor_id.strip().replace("/", "~")
    url = f"https://api.apify.com/v2/acts/{clean_actor}/run-sync-get-dataset-items"
    since_date = (datetime.now(timezone.utc) - timedelta(days=LOOKBACK_DAYS)).strftime("%Y-%m-%d")

    actor_input = (
        {"searches": [query], "maxItems": max_items, "sort": "new"}
        if platform == "reddit"
        else {"searchTerms": [query], "maxItems": max_items, "start": since_date}
    )

    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await _post_with_retry(
            client,
            url,
            params={"token": settings.APIFY_API_TOKEN, "limit": max_items},
            json=actor_input,
        )
        raw_items = response.json()

    if not isinstance(raw_items, list):
        return []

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
        pub_utc = _to_utc_iso(item.get("createdAt") or item.get("publishedAt") or item.get("created_utc"))
        if not _within_lookback(pub_utc, LOOKBACK_DAYS):
            continue
        texts_to_score.append(post_text[:500])
        normalized_items.append((item, pub_utc))

    scored = analyze_texts(texts_to_score) if texts_to_score else []
    posts = []
    for idx, (item, pub_utc) in enumerate(normalized_items):
        sentiment = scored[idx] if idx < len(scored) else {}
        author_obj = item.get("author") if isinstance(item.get("author"), dict) else {}
        followers = (
            author_obj.get("followers")
            or item.get("authorFollowers")
            or item.get("followersCount")
            or item.get("user_followers")
        )
        posts.append(
            {
                "platform": platform,
                "external_post_id": str(item.get("id") or item.get("url") or f"{platform}-{idx}-{pub_utc}"),
                "author_name": (
                    author_obj.get("userName")
                    or item.get("authorName")
                    or item.get("username")
                    or (item.get("author") if isinstance(item.get("author"), str) else None)
                ),
                "author_followers": max(int(followers), 0) if followers is not None else None,
                "post_text": texts_to_score[idx],
                "post_url": item.get("url") or item.get("postUrl"),
                "published_at": pub_utc,
                "likes": max(int(item.get("likeCount") or item.get("likes") or item.get("upVotes") or 0), 0),
                "reposts": max(int(item.get("retweetCount") or item.get("reposts") or 0), 0),
                "replies": max(int(item.get("replyCount") or item.get("replies") or item.get("numberOfComments") or 0), 0),
                "views": max(int(item.get("viewCount") or item.get("views") or 0), 0),
                "sentiment_label": sentiment.get("sentiment_label", "neutral"),
                "confidence": sentiment.get("confidence", 0.5),
                "positive_score": sentiment.get("positive_score", 0.0),
                "negative_score": sentiment.get("negative_score", 0.0),
                "neutral_score": sentiment.get("neutral_score", 1.0),
                "model_name": sentiment.get("model_name", settings.MODEL_NAME),
            }
        )
    return posts


async def fetch_apify_social_posts(query: str, max_items: int = 10) -> dict:
    """Fetch social posts from up to 2 distinct Apify platforms (Twitter/X + Reddit)."""
    if not settings.APIFY_API_TOKEN:
        return {"status": "skipped", "message": "APIFY_API_TOKEN is not configured.", "sources": [], "posts": []}

    sources_configured = []
    tasks = []
    if settings.APIFY_ACTOR_ID_TWITTER:
        sources_configured.append("twitter")
        tasks.append(_fetch_apify_actor("twitter", settings.APIFY_ACTOR_ID_TWITTER, query, max_items))
    if settings.APIFY_ACTOR_ID_REDDIT:
        sources_configured.append("reddit")
        tasks.append(_fetch_apify_actor("reddit", settings.APIFY_ACTOR_ID_REDDIT, query, max_items))

    if not tasks:
        return {
            "status": "skipped",
            "message": "Configure APIFY_ACTOR_ID_TWITTER and APIFY_ACTOR_ID_REDDIT in ai-service/.env.",
            "sources": [],
            "posts": [],
        }

    batches = await asyncio.gather(*tasks, return_exceptions=True)
    posts = []
    errors = []
    for src, res in zip(sources_configured, batches):
        if isinstance(res, Exception):
            errors.append(f"{src}: {res}")
        else:
            posts.extend(res)

    return {
        "status": "success" if posts or not errors else "error",
        "sources": sources_configured,
        "count": len(posts),
        "errors": errors,
        "posts": posts,
    }


async def run_ingestion_for_ticker(ticker: str | None = None) -> dict:
    """Run market data + Exa (or NewsAPI fallback) + 2 Apify social sources + FinBERT scoring."""
    target = (ticker or "0700.HK").strip().upper()
    market_summary = fetch_latest_price_summary(target)
    search_query = TICKER_SEARCH_QUERIES.get(target, target)

    news_result = {"status": "skipped", "count": 0, "articles": []}
    if settings.EXA_API_KEY:
        try:
            news_result = await fetch_exa_news(search_query, num_results=5)
        except Exception as exc:
            if settings.NEWS_API_KEY:
                news_result = await fetch_newsapi_articles(search_query, page_size=5)
            else:
                news_result = {"status": "error", "provider": "exa", "message": str(exc), "count": 0, "articles": []}
    elif settings.NEWS_API_KEY:
        news_result = await fetch_newsapi_articles(search_query, page_size=5)

    social_result = await fetch_apify_social_posts(search_query, max_items=10)

    return {
        "status": "success",
        "ticker": target,
        "market_data": market_summary,
        "news": news_result,
        "social": social_result,
    }
