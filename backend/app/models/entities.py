from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import JSON

from app.db.session import Base


class ProviderSetting(Base):
    __tablename__ = "provider_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    provider_name: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    api_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    api_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class EmailSetting(Base):
    __tablename__ = "email_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    sender_email: Mapped[str] = mapped_column(String(255))
    sender_auth_code: Mapped[str] = mapped_column(Text)
    receiver_email: Mapped[str] = mapped_column(String(255))
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SearchTask(Base):
    __tablename__ = "search_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(255), index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    source: Mapped[str] = mapped_column(String(50), default="pubmed")
    query_builder: Mapped[dict] = mapped_column(JSON, default=dict)
    raw_query: Mapped[str | None] = mapped_column(Text, nullable=True)
    generated_query: Mapped[str] = mapped_column(Text)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    auto_sync_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    schedule: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    notify_on_new_results: Mapped[bool] = mapped_column(Boolean, default=True)
    enrich_with_easyscholar: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    sync_jobs: Mapped[list["SyncJob"]] = relationship(back_populates="task")


class Paper(Base):
    __tablename__ = "papers"
    __table_args__ = (
        UniqueConstraint("doi", name="uq_papers_doi"),
        UniqueConstraint("wos_id", name="uq_papers_wos_id"),
        UniqueConstraint("pmid", name="uq_papers_pmid"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(Text, index=True)
    authors: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    journal: Mapped[str | None] = mapped_column(String(500), nullable=True, index=True)
    issn: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    eissn: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    year: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    published_date: Mapped[str | None] = mapped_column(String(20), nullable=True, index=True)
    volume: Mapped[str | None] = mapped_column(String(100), nullable=True)
    issue: Mapped[str | None] = mapped_column(String(100), nullable=True)
    pages: Mapped[str | None] = mapped_column(String(100), nullable=True)
    doi: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    wos_id: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    pmid: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    pmcid: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    abstract: Mapped[str | None] = mapped_column(Text, nullable=True)
    keywords: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    citation_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    source: Mapped[str] = mapped_column(String(50), default="wos")
    raw_payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class TaskPaper(Base):
    __tablename__ = "task_papers"
    __table_args__ = (UniqueConstraint("task_id", "paper_id", name="uq_task_paper"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    task_id: Mapped[int] = mapped_column(ForeignKey("search_tasks.id"))
    paper_id: Mapped[int] = mapped_column(ForeignKey("papers.id"))
    first_seen_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class JournalMetric(Base):
    __tablename__ = "journal_metrics"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    journal_name: Mapped[str] = mapped_column(String(500), index=True)
    issn: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    eissn: Mapped[str | None] = mapped_column(String(50), nullable=True, index=True)
    impact_factor: Mapped[str | None] = mapped_column(String(50), nullable=True)
    jcr_quartile: Mapped[str | None] = mapped_column(String(50), nullable=True)
    cas_quartile: Mapped[str | None] = mapped_column(String(50), nullable=True)
    cas_subject: Mapped[str | None] = mapped_column(String(255), nullable=True)
    journal_level: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_oa: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    raw_payload: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class SyncJob(Base):
    __tablename__ = "sync_jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    task_id: Mapped[int | None] = mapped_column(ForeignKey("search_tasks.id"), nullable=True)
    job_type: Mapped[str] = mapped_column(String(50))
    status: Mapped[str] = mapped_column(String(50), default="running")
    generated_query: Mapped[str | None] = mapped_column(Text, nullable=True)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    total_found: Mapped[int] = mapped_column(Integer, default=0)
    total_saved: Mapped[int] = mapped_column(Integer, default=0)
    total_new: Mapped[int] = mapped_column(Integer, default=0)
    total_updated: Mapped[int] = mapped_column(Integer, default=0)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    task: Mapped[SearchTask | None] = relationship(back_populates="sync_jobs")
