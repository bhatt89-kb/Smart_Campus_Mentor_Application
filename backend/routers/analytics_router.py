from fastapi import APIRouter
from fastapi.responses import JSONResponse
import analytics

router = APIRouter(prefix="/api", tags=["analytics"])


@router.get("/analytics")
def get_analytics():
    return JSONResponse(content=analytics.get_dashboard_data())


@router.delete("/analytics")
def clear_analytics():
    analytics.clear_analytics()
    return {"ok": True, "message": "Analytics log cleared."}
