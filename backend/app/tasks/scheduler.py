import asyncio

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import SearchTask
from app.services.sync_service import run_task_sync

scheduler = BackgroundScheduler(timezone="Asia/Shanghai")


def reload_scheduler() -> None:
    if not scheduler.running:
        return
    scheduler.remove_all_jobs()
    db = SessionLocal()
    try:
        tasks = db.scalars(
            select(SearchTask).where(SearchTask.enabled == True, SearchTask.auto_sync_enabled == True)
        ).all()
        for task in tasks:
            _add_task_job(task.id, task.schedule or {})
    finally:
        db.close()


def _add_task_job(task_id: int, schedule: dict) -> None:
    kind = schedule.get("type", "daily")
    hour, minute = _parse_time(schedule.get("time", "09:00"))
    if kind == "weekly":
        scheduler.add_job(_sync_task, "cron", day_of_week=schedule.get("day_of_week", "mon"), hour=hour, minute=minute, args=[task_id])
    elif kind == "monthly":
        scheduler.add_job(_sync_task, "cron", day=schedule.get("day", 1), hour=hour, minute=minute, args=[task_id])
    elif kind == "cron" and schedule.get("cron"):
        parts = str(schedule["cron"]).split()
        if len(parts) == 5:
            scheduler.add_job(_sync_task, "cron", minute=parts[0], hour=parts[1], day=parts[2], month=parts[3], day_of_week=parts[4], args=[task_id])
    else:
        scheduler.add_job(_sync_task, "cron", hour=hour, minute=minute, args=[task_id])


def _sync_task(task_id: int) -> None:
    db = SessionLocal()
    try:
        asyncio.run(run_task_sync(db, task_id))
    finally:
        db.close()


def _parse_time(value: str) -> tuple[int, int]:
    hour, minute = value.split(":", 1)
    return int(hour), int(minute)
