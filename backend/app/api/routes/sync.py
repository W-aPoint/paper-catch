from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db.session import SessionLocal, get_db
from app.models import SyncJob
from app.schemas.common import SyncJobOut
from app.services.sync_service import run_task_sync

router = APIRouter()


@router.post("/tasks/{task_id}", response_model=SyncJobOut)
async def sync_task_now(task_id: int, limit: int = 50, db: Session = Depends(get_db)):
    return await run_task_sync(db, task_id, limit=limit)


@router.post("/tasks/{task_id}/background")
def sync_task_background(task_id: int, background_tasks: BackgroundTasks, limit: int = 50):
    background_tasks.add_task(_run_background_sync, task_id, limit)
    return {"queued": True, "task_id": task_id}


@router.get("/jobs", response_model=list[SyncJobOut])
def list_jobs(db: Session = Depends(get_db)):
    jobs = db.scalars(select(SyncJob).order_by(SyncJob.id.desc()).limit(100)).all()
    return [_job_out(job) for job in jobs]


@router.get("/jobs/{job_id}", response_model=SyncJobOut)
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.get(SyncJob, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return _job_out(job)


@router.delete("/jobs")
def clear_jobs(db: Session = Depends(get_db)):
    db.execute(delete(SyncJob))
    db.commit()
    return {"ok": True}


async def _run_background_sync(task_id: int, limit: int) -> None:
    db = SessionLocal()
    try:
        await run_task_sync(db, task_id, limit=limit)
    finally:
        db.close()


def _job_out(job: SyncJob) -> dict:
    return {
        "id": job.id,
        "task_id": job.task_id,
        "task_name": job.task.name if job.task else None,
        "job_type": job.job_type,
        "status": job.status,
        "generated_query": job.generated_query,
        "started_at": job.started_at,
        "finished_at": job.finished_at,
        "total_found": job.total_found,
        "total_saved": job.total_saved,
        "total_new": job.total_new,
        "total_updated": job.total_updated,
        "error_message": job.error_message,
    }
