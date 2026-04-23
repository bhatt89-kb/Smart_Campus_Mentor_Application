"""
backend/core/rag.py — Re-exports the root rag.py ask() for use by FastAPI routers.
"""
from rag import ask, get_vector_store, decompose_query, retrieve_chunks, generate_answer

__all__ = ["ask", "get_vector_store", "decompose_query", "retrieve_chunks", "generate_answer"]
