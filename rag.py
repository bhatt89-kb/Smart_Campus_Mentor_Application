"""
rag.py — Smart Campus Mentor v3 — Retrieval + Generation Engine.

Features:
  ✅ Multi-query reasoning  — decomposes complex questions into sub-queries
  ✅ Rich metadata filters  — doc_type, department, year (Endee $eq / $in)
  ✅ Conversational memory  — sliding window of last N turns injected into prompt
  ✅ Confidence scoring     — cosine similarity threshold; low-score → reject
  ✅ Analytics logging      — every call recorded via analytics.py
"""

import os
import re
from dotenv import load_dotenv
from openai import OpenAI

from langchain_huggingface import HuggingFaceEmbeddings
from langchain_endee import EndeeVectorStore, RetrievalMode, EndeeModelSparse

import analytics

from config.settings import (
    ENDEE_TOKEN, OPENAI_KEY, INDEX_NAME, EMBED_MODEL,
    DIMENSION, TOP_K, CONFIDENCE_THRESH, MEMORY_WINDOW,
)

load_dotenv()

_vector_store  = None
_embeddings    = None
_openai_client = None


# ─────────────────────────────────────────────────────────────────────────────
# Singletons
# ─────────────────────────────────────────────────────────────────────────────

def _get_embeddings():
    global _embeddings
    if _embeddings is None:
        _embeddings = HuggingFaceEmbeddings(model_name=EMBED_MODEL)
    return _embeddings


def get_vector_store():
    global _vector_store
    if _vector_store is None:
        sparse = EndeeModelSparse()
        _vector_store = EndeeVectorStore.from_existing_index(
            index_name=INDEX_NAME,
            embedding=_get_embeddings(),
            api_token=ENDEE_TOKEN,
            retrieval_mode=RetrievalMode.HYBRID,
            sparse_embedding=sparse,
        )
    return _vector_store


def _openai():
    global _openai_client
    if _openai_client is None and OPENAI_KEY:
        _openai_client = OpenAI(api_key=OPENAI_KEY)
    return _openai_client


# ─────────────────────────────────────────────────────────────────────────────
# Multi-query decomposition
# ─────────────────────────────────────────────────────────────────────────────

def decompose_query(query: str) -> list[str]:
    """
    Break a complex question into 1-3 simpler sub-queries using the LLM.
    Falls back to [query] if no OpenAI key or decomposition fails.
    """
    client = _openai()
    if not client:
        return [query]

    prompt = (
        "You are a query decomposer for a university information system. "
        "Break the following student question into 1 to 3 simple, self-contained "
        "sub-questions that together cover the full intent. "
        "Return ONLY a numbered list, one sub-question per line. "
        "If the question is already simple, return just the original question.\n\n"
        f"Question: {query}"
    )
    try:
        resp = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            max_tokens=120,
        )
        raw   = resp.choices[0].message.content.strip()
        lines = [re.sub(r"^\d+[\.\)]\s*", "", l).strip()
                 for l in raw.splitlines() if l.strip()]
        return lines[:3] if lines else [query]
    except Exception:
        return [query]


# ─────────────────────────────────────────────────────────────────────────────
# Metadata filtering
# ─────────────────────────────────────────────────────────────────────────────

def _build_endee_filter(doc_type: str, department: str, year: str) -> list | None:
    """
    Compose an Endee filter list from the active sidebar selections.
    Filter fields stored at ingest: doc_type | department | year
    """
    filters = []
    if doc_type   and doc_type.lower()   not in ("all", ""):
        filters.append({"doc_type":   {"$eq": doc_type.lower()}})
    if department and department.lower() not in ("all", ""):
        filters.append({"department": {"$eq": department.lower()}})
    if year       and year.lower()       not in ("all", ""):
        filters.append({"year":       {"$eq": year}})
    return filters if filters else None


# ─────────────────────────────────────────────────────────────────────────────
# Retrieval with deduplication
# ─────────────────────────────────────────────────────────────────────────────

def retrieve_chunks(
    queries:    list[str],
    doc_type:   str = None,
    department: str = None,
    year:       str = None,
) -> tuple[list, float]:
    """
    Run each sub-query against Endee, merge results, deduplicate by content hash.
    Returns (deduplicated_docs, best_confidence_score).
    """
    store        = get_vector_store()
    endee_filter = _build_endee_filter(doc_type, department, year)
    search_kwargs = {"k": TOP_K}
    if endee_filter:
        search_kwargs["filter"] = endee_filter

    retriever   = store.as_retriever(search_kwargs=search_kwargs)
    seen_hashes = set()
    all_docs    = []
    best_score  = 0.0

    for q in queries:
        try:
            scored = store.similarity_search_with_score(
                q,
                k=TOP_K,
                **({"filter": endee_filter} if endee_filter else {}),
            )
            for doc, score in scored:
                h = hash(doc.page_content[:100])
                if h not in seen_hashes:
                    seen_hashes.add(h)
                    all_docs.append(doc)
                    if score > best_score:
                        best_score = float(score)
        except Exception:
            docs = retriever.invoke(q)
            for doc in docs:
                h = hash(doc.page_content[:100])
                if h not in seen_hashes:
                    seen_hashes.add(h)
                    all_docs.append(doc)
            best_score = 0.65

    return all_docs[:TOP_K * 2], best_score


# ─────────────────────────────────────────────────────────────────────────────
# Chat memory injection
# ─────────────────────────────────────────────────────────────────────────────

def _format_memory(history: list[dict]) -> str:
    """Format the last MEMORY_WINDOW turns for injection into the prompt."""
    if not history:
        return ""
    window = history[-MEMORY_WINDOW:]
    lines  = ["--- Previous conversation ---"]
    for turn in window:
        lines.append(f"Student: {turn['query']}")
        ans = turn['answer']
        lines.append(f"Mentor:  {ans[:200]}…" if len(ans) > 200 else f"Mentor:  {ans}")
    lines.append("--- End of previous conversation ---")
    return "\n".join(lines)


# ─────────────────────────────────────────────────────────────────────────────
# Answer generation with confidence gating
# ─────────────────────────────────────────────────────────────────────────────

def generate_answer(
    query:   str,
    docs:    list,
    score:   float,
    history: list[dict],
) -> dict:
    """
    Generate a grounded answer. Rejects if confidence is below threshold.
    Injects chat history for contextual follow-up questions.
    """
    if not docs or score < CONFIDENCE_THRESH:
        return {
            "answer": (
                "❌ **Not enough information found in documents.**\n\n"
                f"Confidence score: `{score:.2f}` (threshold: `{CONFIDENCE_THRESH}`)\n\n"
                "Try rephrasing your question, changing the document filter, or "
                "checking that the relevant PDF has been ingested."
            ),
            "sources":    [],
            "confidence": score,
            "answered":   False,
        }

    context_parts = []
    for d in docs:
        src  = d.metadata.get("source", "unknown")
        page = d.metadata.get("page", "?")
        context_parts.append(f"[Doc: {src} | Page {page}]\n{d.page_content}")
    context      = "\n\n---\n\n".join(context_parts)
    memory_block = _format_memory(history)

    system_prompt = (
        "You are Smart Campus Mentor, a helpful AI assistant for university students. "
        "Your job is to answer questions using ONLY the provided document context. "
        "Rules:\n"
        "1. If the answer is in the context, give a clear, student-friendly response.\n"
        "2. If NOT in the context, say exactly: '❌ Not available in documents.'\n"
        "3. Use the previous conversation for follow-up context, but only cite "
        "   information from the provided document chunks.\n"
        "4. Always mention which document your answer comes from."
    )

    user_prompt = f"""{memory_block}

--- Document Context ---
{context}
--- End Context ---

Student's question: {query}

Answer (cite sources, be concise and clear):"""

    client = _openai()
    if client:
        try:
            resp = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user",   "content": user_prompt},
                ],
                temperature=0.1,
                max_tokens=600,
            )
            answer = resp.choices[0].message.content.strip()
        except Exception as e:
            answer = f"⚠️ LLM error: {e}\n\n**Best matching chunk:**\n{docs[0].page_content[:600]}"
    else:
        answer = (
            f"📋 **Best matching document excerpt:**\n\n"
            f"{docs[0].page_content[:700]}\n\n"
            f"*Source: {docs[0].metadata.get('source','?')} "
            f"— Page {docs[0].metadata.get('page','?')}*\n\n"
            f"_(Set `OPENAI_API_KEY` in `.env` for AI-generated answers)_"
        )

    sources, seen = [], set()
    for doc in docs:
        src = doc.metadata.get("source", "unknown")
        pg  = doc.metadata.get("page", "?")
        key = f"{src}-{pg}"
        if key not in seen:
            seen.add(key)
            sources.append({
                "source":     src,
                "page":       pg,
                "preview":    doc.page_content[:220],
                "doc_type":   doc.metadata.get("doc_type", "general"),
                "department": doc.metadata.get("department", "all"),
                "year":       doc.metadata.get("year", "all"),
            })

    return {
        "answer":     answer,
        "sources":    sources,
        "confidence": round(score, 4),
        "answered":   True,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Main entry point
# ─────────────────────────────────────────────────────────────────────────────

def ask(
    query:      str,
    history:    list[dict] = None,
    doc_type:   str = None,
    department: str = None,
    year:       str = None,
) -> dict:
    """
    Full RAG pipeline:
      1. Decompose query into sub-queries
      2. Retrieve chunks from Endee with metadata filters
      3. Gate on confidence score
      4. Generate answer with chat memory injected
      5. Log to analytics

    Returns: {"answer", "sources", "confidence", "answered", "sub_queries", "record_id"}
    """
    history = history or []

    sub_queries       = decompose_query(query)
    docs, score       = retrieve_chunks(sub_queries, doc_type, department, year)
    result            = generate_answer(query, docs, score, history)
    result["sub_queries"] = sub_queries

    record_id = analytics.log_query(
        query           = query,
        answer          = result["answer"],
        confidence      = result["confidence"],
        sources         = result["sources"],
        doc_type_filter = doc_type,
        department      = department,
        year            = year,
        answered        = result["answered"],
    )
    result["record_id"] = record_id
    return result
