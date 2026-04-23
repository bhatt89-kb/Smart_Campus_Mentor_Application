from pydantic import BaseModel, Field
from typing import Optional


class AskRequest(BaseModel):
    query:      str                       = Field(..., min_length=1, max_length=500)
    doc_type:   Optional[str]             = None
    department: Optional[str]             = None
    year:       Optional[str]             = None
    history:    Optional[list[dict]]      = []


class SourceItem(BaseModel):
    source:     str
    page:       str | int
    preview:    str
    doc_type:   str
    department: str
    year:       str


class AskResponse(BaseModel):
    answer:      str
    sources:     list[SourceItem]
    confidence:  float
    answered:    bool
    sub_queries: list[str]
    record_id:   str


class FeedbackRequest(BaseModel):
    record_id: str
    feedback:  str   # "up" | "down"


class FeedbackResponse(BaseModel):
    ok: bool


class UploadResponse(BaseModel):
    filename:   str
    doc_type:   str
    department: str
    year:       str
    pages:      int
    chunks:     int
    message:    str
