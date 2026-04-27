from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import settings
from app.db.migrations import run_lightweight_migrations
from app.db.session import Base, engine
from app.tasks.scheduler import scheduler


def create_app() -> FastAPI:
    Base.metadata.create_all(bind=engine)
    run_lightweight_migrations()

    app = FastAPI(
        title="Paper Catch API",
        version="0.1.0",
        description="Backend API for configurable Web of Science paper catching.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(api_router, prefix="/api")

    @app.on_event("startup")
    def start_scheduler() -> None:
        scheduler.start()
        from app.tasks.scheduler import reload_scheduler

        reload_scheduler()

    @app.on_event("shutdown")
    def stop_scheduler() -> None:
        scheduler.shutdown(wait=False)

    return app


app = create_app()
