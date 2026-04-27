from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import SearchTask
from app.schemas.common import QueryPreviewIn, QueryPreviewOut, SearchTaskIn, SearchTaskOut
from app.services.query_builder import generate_query
from app.tasks.scheduler import reload_scheduler

router = APIRouter()


@router.post("/preview-query", response_model=QueryPreviewOut)
def preview_query(payload: QueryPreviewIn):
    try:
        return QueryPreviewOut(generated_query=generate_query(payload.query_builder, payload.raw_query, payload.source))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("", response_model=list[SearchTaskOut])
def list_tasks(db: Session = Depends(get_db)):
    return db.scalars(select(SearchTask).order_by(SearchTask.id.desc())).all()


@router.post("", response_model=SearchTaskOut)
def create_task(payload: SearchTaskIn, db: Session = Depends(get_db)):
    generated_query = generate_query(payload.query_builder, payload.raw_query, payload.source)
    task = SearchTask(
        name=payload.name,
        description=payload.description,
        source=payload.source,
        query_builder=payload.query_builder.model_dump() if payload.query_builder else {},
        raw_query=payload.raw_query,
        generated_query=generated_query,
        enabled=payload.enabled,
        auto_sync_enabled=payload.auto_sync_enabled,
        schedule=payload.schedule,
        notify_on_new_results=payload.notify_on_new_results,
        enrich_with_easyscholar=payload.enrich_with_easyscholar,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    reload_scheduler()
    return task


@router.get("/{task_id}", response_model=SearchTaskOut)
def get_task(task_id: int, db: Session = Depends(get_db)):
    task = db.get(SearchTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.put("/{task_id}", response_model=SearchTaskOut)
def update_task(task_id: int, payload: SearchTaskIn, db: Session = Depends(get_db)):
    task = db.get(SearchTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.name = payload.name
    task.description = payload.description
    task.source = payload.source
    task.query_builder = payload.query_builder.model_dump() if payload.query_builder else {}
    task.raw_query = payload.raw_query
    task.generated_query = generate_query(payload.query_builder, payload.raw_query, payload.source)
    task.enabled = payload.enabled
    task.auto_sync_enabled = payload.auto_sync_enabled
    task.schedule = payload.schedule
    task.notify_on_new_results = payload.notify_on_new_results
    task.enrich_with_easyscholar = payload.enrich_with_easyscholar
    db.commit()
    db.refresh(task)
    reload_scheduler()
    return task


@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.get(SearchTask, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
    reload_scheduler()
    return {"ok": True}
