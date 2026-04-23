"""
analytics.py — Persistent analytics engine for Smart Campus Mentor v3.

Tracks every query, answer, confidence score, feedback, and unanswered
questions. Stores to a local JSON file so data survives across restarts.

Used by:
  - rag.py / backend/core/rag.py → log_query()
  - app.py / backend/routers/    → log_feedback(), get_dashboard_data()
"""

import json
import os
from datetime import datetime
from collections import Counter

try:
    from config.settings import ANALYTICS_FILE
except ImportError:
    ANALYTICS_FILE = "logs/analytics_log.json"

os.makedirs(os.path.dirname(ANALYTICS_FILE), exist_ok=True)


# ─────────────────────────────────────────────────────────────────────────────
# Internal helpers
# ─────────────────────────────────────────────────────────────────────────────

def _load() -> dict:
    if os.path.exists(ANALYTICS_FILE):
        with open(ANALYTICS_FILE, "r") as f:
            return json.load(f)
    return {"queries": []}


def _save(data: dict):
    with open(ANALYTICS_FILE, "w") as f:
        json.dump(data, f, indent=2)


# ─────────────────────────────────────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────────────────────────────────────

def log_query(
    query: str,
    answer: str,
    confidence: float,
    sources: list,
    doc_type_filter: str,
    department: str,
    year: str,
    answered: bool,
) -> str:
    """
    Append one query record. Returns the record's ID so feedback can be linked.
    """
    data = _load()
    record_id = f"q_{len(data['queries'])}_{int(datetime.now().timestamp())}"
    record = {
        "id":         record_id,
        "timestamp":  datetime.now().isoformat(),
        "query":      query,
        "answer":     answer[:300],
        "confidence": round(confidence, 4),
        "sources":    [s.get("source", "?") for s in sources],
        "doc_type":   doc_type_filter or "all",
        "department": department or "all",
        "year":       year or "all",
        "answered":   answered,
        "feedback":   None,
    }
    data["queries"].append(record)
    _save(data)
    return record_id


def log_feedback(record_id: str, feedback: str):
    """Set feedback ('up' or 'down') for a previously logged query."""
    data = _load()
    for q in data["queries"]:
        if q["id"] == record_id:
            q["feedback"] = feedback
            break
    _save(data)


def get_dashboard_data() -> dict:
    """
    Compute all dashboard metrics from the log.
    Returns a dict ready for Streamlit rendering.
    """
    data    = _load()
    queries = data["queries"]

    if not queries:
        return {"empty": True}

    total          = len(queries)
    answered       = [q for q in queries if q["answered"]]
    unanswered     = [q for q in queries if not q["answered"]]
    thumbs_up      = [q for q in queries if q["feedback"] == "up"]
    thumbs_down    = [q for q in queries if q["feedback"] == "down"]
    avg_confidence = sum(q["confidence"] for q in queries) / total

    stopwords = {
        "what", "is", "the", "a", "an", "how", "in", "of", "for", "are",
        "my", "me", "do", "i", "to", "and", "or", "at", "on", "by", "?"
    }
    all_words   = " ".join(q["query"].lower() for q in queries).split()
    topic_counts = Counter(w for w in all_words if w not in stopwords and len(w) > 3)
    top_topics   = topic_counts.most_common(8)

    day_counts: dict = {}
    for q in queries:
        day = q["timestamp"][:10]
        day_counts[day] = day_counts.get(day, 0) + 1
    day_series = sorted(day_counts.items())[-7:]

    conf_buckets = {"High (>0.75)": 0, "Medium (0.5–0.75)": 0, "Low (<0.5)": 0}
    for q in queries:
        c = q["confidence"]
        if   c > 0.75: conf_buckets["High (>0.75)"]      += 1
        elif c > 0.50: conf_buckets["Medium (0.5–0.75)"]  += 1
        else:          conf_buckets["Low (<0.5)"]          += 1

    doc_type_counts = Counter(q["doc_type"]    for q in queries)
    dept_counts     = Counter(q["department"]  for q in queries)

    return {
        "empty":            False,
        "total":            total,
        "answered_count":   len(answered),
        "unanswered_count": len(unanswered),
        "answer_rate":      round(len(answered) / total * 100, 1),
        "avg_confidence":   round(avg_confidence, 3),
        "thumbs_up":        len(thumbs_up),
        "thumbs_down":      len(thumbs_down),
        "top_topics":       top_topics,
        "day_series":       day_series,
        "conf_buckets":     conf_buckets,
        "doc_type_counts":  dict(doc_type_counts),
        "dept_counts":      dict(dept_counts),
        "unanswered_list":  [q["query"] for q in unanswered[-10:]],
        "recent_queries":   queries[-5:][::-1],
    }


def clear_analytics():
    """Wipe the log (used by admin reset button)."""
    _save({"queries": []})
