from fastapi import APIRouter, Depends
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Paper, ProviderSetting, TaskPaper
from app.schemas.common import PaperOut
from app.services.easyscholar_client import EasyScholarClient
from app.services.journal_metrics import find_journal_metric, upsert_journal_metric

router = APIRouter()


@router.get("", response_model=list[PaperOut])
def list_papers(
    keyword: str | None = None,
    journal: str | None = None,
    year: int | None = None,
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    stmt = select(Paper)
    if keyword:
        stmt = stmt.where(Paper.title.contains(keyword))
    if journal:
        stmt = stmt.where(Paper.journal.contains(journal))
    if year:
        stmt = stmt.where(Paper.year == year)
    stmt = stmt.order_by(Paper.year.desc().nullslast(), Paper.id.desc()).limit(limit).offset(offset)
    papers = db.scalars(stmt).all()
    return [_paper_with_metric(db, paper) for paper in papers]


@router.delete("")
def clear_papers(db: Session = Depends(get_db)):
    db.execute(delete(TaskPaper))
    db.execute(delete(Paper))
    db.commit()
    return {"ok": True}


@router.post("/enrich-journals")
async def enrich_existing_papers(db: Session = Depends(get_db)):
    provider = db.scalar(select(ProviderSetting).where(ProviderSetting.provider_name == "easyscholar", ProviderSetting.enabled == True))
    if not provider or not provider.api_key:
        return {"ok": False, "updated": 0, "message": "EasyScholar API Key is required"}

    client = EasyScholarClient(provider.api_url, provider.api_key)
    papers = db.scalars(select(Paper)).all()
    seen: set[tuple[str | None, str | None]] = set()
    updated = 0
    for paper in papers:
        key = (paper.journal, paper.issn)
        if key in seen:
            continue
        seen.add(key)
        payload = await client.lookup_journal(paper.journal, paper.issn)
        if payload and payload.get("code") == 200:
            upsert_journal_metric(db, payload, paper.journal, paper.issn, paper.eissn)
            updated += 1
    db.commit()
    return {"ok": True, "updated": updated}


def _paper_with_metric(db: Session, paper: Paper) -> dict:
    metric = find_journal_metric(db, paper.journal, paper.issn, paper.eissn)

    return {
        "id": paper.id,
        "title": paper.title,
        "authors": paper.authors,
        "journal": paper.journal,
        "issn": paper.issn,
        "eissn": paper.eissn,
        "year": paper.year,
        "published_date": paper.published_date,
        "doi": paper.doi,
        "wos_id": paper.wos_id,
        "pmid": paper.pmid,
        "pmcid": paper.pmcid,
        "source": paper.source,
        "citation_count": paper.citation_count,
        "impact_factor": metric.impact_factor if metric else None,
        "jcr_quartile": metric.jcr_quartile if metric else None,
        "cas_quartile": metric.cas_quartile if metric else None,
        "journal_level": metric.journal_level if metric else None,
        "created_at": paper.created_at,
        "updated_at": paper.updated_at,
    }
