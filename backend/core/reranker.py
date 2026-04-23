"""
backend/core/reranker.py — Simple score-based reranker.

Takes a list of (doc, score) tuples and returns the top-N docs
sorted by descending score. Can be swapped for a cross-encoder later.
"""
from config.settings import RERANK_TOP_N


def rerank(scored_docs: list[tuple], top_n: int = RERANK_TOP_N) -> list:
    """
    Args:
        scored_docs: list of (LangChain Document, float_score) tuples
        top_n: how many to keep

    Returns:
        List of Documents, sorted by score descending, trimmed to top_n.
    """
    sorted_docs = sorted(scored_docs, key=lambda x: x[1], reverse=True)
    return [doc for doc, _ in sorted_docs[:top_n]]
