"""
ingest.py — Smart Campus Mentor v3 — Ingestion Pipeline.

Run once to load PDFs into Endee. Settings are read from config/settings.py
(which itself reads from .env).

Filename conventions for best metadata detection:
  syllabus_cse_2024.pdf     → doc_type=syllabus, department=cse, year=2024
  placement_report_2023.pdf → doc_type=placement, year=2023
  hostel_rules.pdf          → doc_type=hostel

Usage:
  python ingest.py
"""

import os
import re
import glob
from dotenv import load_dotenv

from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_endee import EndeeVectorStore, RetrievalMode, EndeeModelSparse
from endee import Precision

from config.settings import (
    ENDEE_TOKEN, INDEX_NAME, DATA_DIR,
    EMBED_MODEL, DIMENSION, CHUNK_SIZE, CHUNK_OVERLAP,
)

load_dotenv()

# ── Keyword tables ─────────────────────────────────────────────────────────────
DEPT_KEYWORDS = ["cse", "ece", "me", "civil", "it", "eee", "mba", "mca"]
YEAR_PATTERN  = re.compile(r"(20\d{2})")

DOC_TYPE_MAP = {
    "syllabus":   "syllabus",
    "curriculum": "syllabus",
    "rule":       "rules",
    "regulation": "rules",
    "placement":  "placement",
    "recruit":    "placement",
    "hostel":     "hostel",
    "dormitory":  "hostel",
    "academic":   "rules",
    "notice":     "general",
}


def _infer_metadata(filename: str) -> dict:
    """
    Infer doc_type, department, and year from the PDF filename.

    Examples:
      syllabus_cse_2024.pdf  → {doc_type: syllabus, department: cse, year: 2024}
      placement_2023.pdf     → {doc_type: placement, department: all,  year: 2023}
      rules.pdf              → {doc_type: rules,     department: all,  year: all}
    """
    name = filename.lower()

    doc_type = "general"
    for keyword, dtype in DOC_TYPE_MAP.items():
        if keyword in name:
            doc_type = dtype
            break

    department = "all"
    for dept in DEPT_KEYWORDS:
        if dept in name.split("_") or f"_{dept}" in name or f"{dept}_" in name:
            department = dept
            break

    year_match = YEAR_PATTERN.search(name)
    year = year_match.group(1) if year_match else "all"

    return {"doc_type": doc_type, "department": department, "year": year}


def load_pdfs(data_dir: str) -> list:
    all_docs = []
    pdf_files = glob.glob(os.path.join(data_dir, "*.pdf"))

    if not pdf_files:
        print(f"⚠️  No PDFs in '{data_dir}/'. Add your university PDFs and re-run.")
        return []

    for pdf_path in pdf_files:
        filename    = os.path.basename(pdf_path)
        source_name = os.path.splitext(filename)[0]
        meta        = _infer_metadata(filename)

        print(f"📄 {filename}")
        print(f"   doc_type={meta['doc_type']}  dept={meta['department']}  year={meta['year']}")

        loader = PyPDFLoader(pdf_path)
        docs   = loader.load()

        for doc in docs:
            doc.metadata.update({
                "source":     source_name,
                "file":       pdf_path,
                "doc_type":   meta["doc_type"],
                "department": meta["department"],
                "year":       meta["year"],
            })

        all_docs.extend(docs)
        print(f"   → {len(docs)} pages\n")

    return all_docs


def split_documents(docs: list) -> list:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\n\n", "\n", ".", " ", ""],
    )
    chunks = splitter.split_documents(docs)
    print(f"✂️  {len(chunks)} chunks from {len(docs)} pages\n")
    return chunks


def ingest():
    print("🚀 Smart Campus Mentor v3 — Ingestion Pipeline\n")
    print("=" * 52)

    docs = load_pdfs(DATA_DIR)
    if not docs:
        return

    chunks = split_documents(docs)

    print(f"🧠 Loading embedding model: {EMBED_MODEL}")
    embeddings = HuggingFaceEmbeddings(model_name=EMBED_MODEL)

    print("⚡ Setting up BM25 sparse model...")
    sparse = EndeeModelSparse()

    print(f"\n📦 Storing {len(chunks)} chunks in Endee index '{INDEX_NAME}'...")
    EndeeVectorStore.from_documents(
        documents=chunks,
        embedding=embeddings,
        index_name=INDEX_NAME,
        api_token=ENDEE_TOKEN,
        dimension=DIMENSION,
        space_type="cosine",
        precision=Precision.INT8,
        retrieval_mode=RetrievalMode.HYBRID,
        sparse_embedding=sparse,
        force_recreate=True,
    )

    from collections import Counter
    type_counts = Counter(c.metadata["doc_type"] for c in chunks)
    dept_counts = Counter(c.metadata["department"] for c in chunks)
    year_counts = Counter(c.metadata["year"] for c in chunks)

    print("\n✅ Ingestion complete!")
    print(f"   Index       : {INDEX_NAME}")
    print(f"   Total chunks: {len(chunks)}")
    print(f"   By type     : {dict(type_counts)}")
    print(f"   By dept     : {dict(dept_counts)}")
    print(f"   By year     : {dict(year_counts)}")
    print("\nNext step — Streamlit UI:  streamlit run app.py")
    print("Next step — FastAPI:       uvicorn backend.main:app --reload --port 8000")


if __name__ == "__main__":
    ingest()
