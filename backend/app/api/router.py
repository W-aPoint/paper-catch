from fastapi import APIRouter

from app.api.routes import export, papers, settings, sync, tasks


api_router = APIRouter()
api_router.include_router(settings.router, prefix="/settings", tags=["settings"])
api_router.include_router(tasks.router, prefix="/tasks", tags=["tasks"])
api_router.include_router(papers.router, prefix="/papers", tags=["papers"])
api_router.include_router(sync.router, prefix="/sync", tags=["sync"])
api_router.include_router(export.router, prefix="/export", tags=["export"])
