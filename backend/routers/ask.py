from fastapi import APIRouter
from backend.models.schemas import AskRequest, AskResponse, FeedbackRequest, FeedbackResponse
from backend.core.rag import ask
import analytics

router = APIRouter(prefix="/api", tags=["ask"])


@router.post("/ask", response_model=AskResponse)
def ask_endpoint(req: AskRequest):
    result = ask(
        query      = req.query,
        history    = req.history or [],
        doc_type   = req.doc_type,
        department = req.department,
        year       = req.year,
    )
    return AskResponse(**result)


@router.post("/feedback", response_model=FeedbackResponse)
def feedback_endpoint(req: FeedbackRequest):
    analytics.log_feedback(req.record_id, req.feedback)
    return FeedbackResponse(ok=True)
