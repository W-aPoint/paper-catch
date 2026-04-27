from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import EmailSetting, JournalMetric, Paper, ProviderSetting, SearchTask, SyncJob, TaskPaper
from app.services.easyscholar_client import EasyScholarClient
from app.services.email_service import send_email
from app.services.journal_metrics import find_journal_metric, upsert_journal_metric
from app.services.pubmed_client import PubMedClient
from app.services.wos_client import WosClient


async def run_task_sync(db: Session, task_id: int, limit: int = 50) -> SyncJob:
    task = db.get(SearchTask, task_id)
    if not task:
        raise ValueError("Search task not found")

    source = task.source or "pubmed"
    job = SyncJob(task_id=task.id, job_type=source, status="running", generated_query=task.generated_query)
    db.add(job)
    db.commit()
    db.refresh(job)

    try:
        records = await _search_records(db, source, task.generated_query, limit)
        new_papers: list[Paper] = []
        saved = 0
        updated = 0

        for record in records:
            paper = _find_existing_paper(db, record.get("doi"), record.get("wos_id"), record.get("pmid"))
            if paper:
                _update_paper(paper, record)
                updated += 1
            else:
                paper = Paper(**record)
                db.add(paper)
                db.flush()
                new_papers.append(paper)
                saved += 1

            exists = db.scalar(
                select(TaskPaper).where(TaskPaper.task_id == task.id, TaskPaper.paper_id == paper.id)
            )
            if not exists:
                db.add(TaskPaper(task_id=task.id, paper_id=paper.id))

        if task.enrich_with_easyscholar:
            await _enrich_journals(db, records)

        job.status = "success"
        job.total_found = len(records)
        job.total_saved = saved
        job.total_new = len(new_papers)
        job.total_updated = updated
        job.finished_at = datetime.utcnow()
        db.commit()

        if new_papers and task.notify_on_new_results:
            _notify_new_papers(db, task, new_papers)

    except Exception as exc:
        job.status = "failed"
        job.error_message = str(exc)
        job.finished_at = datetime.utcnow()
        db.commit()

    db.refresh(job)
    return job


def _get_provider(db: Session, name: str) -> ProviderSetting | None:
    return db.scalar(select(ProviderSetting).where(ProviderSetting.provider_name == name, ProviderSetting.enabled == True))


async def _search_records(db: Session, source: str, query: str, limit: int) -> list[dict]:
    if source == "wos":
        wos = _get_provider(db, "wos")
        if not wos or not wos.api_url or not wos.api_key:
            raise ValueError("Web of Science API URL and API Key are required")
        return await WosClient(wos.api_url, wos.api_key).search(query, limit=limit)

    if source == "pubmed":
        pubmed = _get_provider(db, "pubmed")
        return await PubMedClient(
            api_url=pubmed.api_url if pubmed else None,
            api_key=pubmed.api_key if pubmed else None,
        ).search(query, limit=limit)

    raise ValueError(f"Unsupported search source: {source}")


def _find_existing_paper(db: Session, doi: str | None, wos_id: str | None, pmid: str | None) -> Paper | None:
    if doi:
        paper = db.scalar(select(Paper).where(Paper.doi == doi))
        if paper:
            return paper
    if pmid:
        paper = db.scalar(select(Paper).where(Paper.pmid == pmid))
        if paper:
            return paper
    if wos_id:
        return db.scalar(select(Paper).where(Paper.wos_id == wos_id))
    return None


def _update_paper(paper: Paper, record: dict) -> None:
    for key, value in record.items():
        if value is not None and hasattr(paper, key):
            setattr(paper, key, value)


async def _enrich_journals(db: Session, records: list[dict]) -> None:
    provider = _get_provider(db, "easyscholar")
    if not provider or not provider.api_key:
        return
    client = EasyScholarClient(provider.api_url, provider.api_key)
    for record in records:
        payload = await client.lookup_journal(record.get("journal"), record.get("issn"))
        if not payload or payload.get("code") != 200:
            continue
        upsert_journal_metric(db, payload, record.get("journal"), record.get("issn"), record.get("eissn"))


def _notify_new_papers(db: Session, task: SearchTask, papers: list[Paper]) -> None:
    email = db.scalar(select(EmailSetting).where(EmailSetting.enabled == True).order_by(EmailSetting.id.desc()))
    if not email:
        return
    lines = [
        f"检索任务: {task.name}",
        f"检索来源: {task.source}",
        f"新增论文数: {len(papers)}",
        "",
    ]
    for index, paper in enumerate(papers[:20], start=1):
        metric = find_journal_metric(db, paper.journal, paper.issn, paper.eissn)
        lines.append(f"{index}. {paper.title}")
        lines.append(f"   发表时间: {paper.year or '未知'}")
        lines.append(f"   期刊名称: {paper.journal or '未知'}")
        lines.append(f"   SCI升级版分区: {(metric.cas_quartile if metric and metric.cas_quartile else '未知')}")
        lines.append(f"   期刊 IF: {(metric.impact_factor if metric and metric.impact_factor else '未知')}")
        lines.append(f"   DOI: {paper.doi or '未知'}")
        lines.append(f"   作者: {'; '.join(paper.authors or []) or '未知'}")
        lines.append("")
    if len(papers) > 20:
        lines.append(f"... 还有 {len(papers) - 20} 篇未在邮件中展示")

    send_email(
        email.sender_email,
        email.sender_auth_code,
        email.receiver_email,
        f"[Paper Catch] {task.name} 发现 {len(papers)} 篇新论文",
        "\n".join(lines),
    )
