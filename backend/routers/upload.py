import os
import re
import tempfile
from fastapi import APIRouter, UploadFile, File, HTTPException

from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_endee import EndeeVectorStore, RetrievalMode, EndeeModelSparse
from endee import Precision

from backend.models.schemas import UploadResponse
from config.settings import (
    ENDEE_TOKEN, INDEX_NAME, EMBED_MODEL,
    DIMENSION, CHUNK_SIZE, CHUNK_OVERLAP,
)

router = APIRouter(prefix="/api", tags=["upload"])

DEPT_KEYWORDS = ["cse", "ece", "me", "civil", "it", "eee", "mba", "mca"]
YEAR_PATTERN  = re.compile(r"(20\d{2})")
DOC_TYPE_MAP  = {
    "syllabus": "syllabus", "curriculum": "syllabus",
    "rule": "rules", "regulation": "rules", "academic": "rules",
    "placement": "placement", "recruit": "placement",
    "hostel": "hostel", "dormitory": "hostel",
}


def _infer_metadata(filename: str) -> dict:
    name     = filename.lower()
    dtype    = next((v for k, v in DOC_TYPE_MAP.items() if k in name), "general")
    dept     = next((d for d in DEPT_KEYWORDS if f"_{d}" in name or f"{d}_" in name), "all")
    ym       = YEAR_PATTERN.search(name)
    return {"doc_type": dtype, "department": dept, "year": ym.group(1) if ym else "all"}


@router.post("/upload", response_model=UploadResponse)
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    meta = _infer_metadata(file.filename)

    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        docs = PyPDFLoader(tmp_path).load()
        source_name = os.path.splitext(file.filename)[0]
        for doc in docs:
            doc.metadata.update({"source": source_name, "file": file.filename, **meta})

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=CHUNK_SIZE, chunk_overlap=CHUNK_OVERLAP,
            separators=["\n\n", "\n", ".", " ", ""],
        )
        chunks = splitter.split_documents(docs)

        embeddings = HuggingFaceEmbeddings(model_name=EMBED_MODEL)
        sparse     = EndeeModelSparse()

        store = EndeeVectorStore.from_existing_index(
            index_name=INDEX_NAME,
            embedding=embeddings,
            api_token=ENDEE_TOKEN,
            retrieval_mode=RetrievalMode.HYBRID,
            sparse_embedding=sparse,
        )
        store.add_documents(chunks)

    finally:
        os.unlink(tmp_path)

    return UploadResponse(
        filename   = file.filename,
        doc_type   = meta["doc_type"],
        department = meta["department"],
        year       = meta["year"],
        pages      = len(docs),
        chunks     = len(chunks),
        message    = f"✅ {len(chunks)} chunks added to index '{INDEX_NAME}'.",
    )
