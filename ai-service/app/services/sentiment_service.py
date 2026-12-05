from functools import lru_cache
from typing import List
from transformers import pipeline

from app.core.config import settings


@lru_cache(maxsize=1)
def _get_finbert_pipeline():
    return pipeline(
        "sentiment-analysis",
        model=settings.MODEL_NAME,
        tokenizer=settings.MODEL_NAME,
        truncation=True,
        max_length=512,
    )


def analyze_texts(texts: List[str]) -> List[dict]:
    """Run FinBERT sentiment classification on a list of financial texts."""
    cleaned = [t.strip() for t in texts if isinstance(t, str) and t.strip()]
    if not cleaned:
        return []

    clf = _get_finbert_pipeline()
    outputs = clf(cleaned)

    results = []
    for text, out in zip(cleaned, outputs):
        raw_label = str(out.get("label", "neutral")).lower()
        label = raw_label if raw_label in {"positive", "negative", "neutral"} else "neutral"
        score = min(max(float(out.get("score", 0.0)), 0.0), 1.0)
        signed_score = score if label == "positive" else (-score if label == "negative" else 0.0)

        pos = score if label == "positive" else 0.0
        neg = score if label == "negative" else 0.0
        neu = score if label == "neutral" else round(max(1.0 - score, 0.0), 4)

        results.append(
            {
                "text": text[:200],
                "sentiment_label": label,
                "confidence": round(score, 4),
                "sentiment_score": round(signed_score, 4),
                "positive_score": round(pos, 4),
                "negative_score": round(neg, 4),
                "neutral_score": round(neu, 4),
                "model_name": settings.MODEL_NAME,
            }
        )
    return results
