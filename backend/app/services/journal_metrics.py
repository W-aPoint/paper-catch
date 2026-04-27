from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import JournalMetric


def upsert_journal_metric(
    db: Session,
    payload: dict[str, Any],
    journal: str | None,
    issn: str | None = None,
    eissn: str | None = None,
) -> JournalMetric:
    metric = find_journal_metric(db, journal, issn, eissn)
    if not metric:
        metric = JournalMetric(journal_name=journal or _pick(payload, "journal", "journalName", "publicationName") or "Unknown", issn=issn, eissn=eissn)
        db.add(metric)

    data = payload.get("data") if isinstance(payload, dict) else None
    official_rank = data.get("officialRank") if isinstance(data, dict) else None

    metric.impact_factor = _official_value(official_rank, "sciif") or _pick(payload, "sciif", "impactFactor", "impact_factor", "IF", "if")
    metric.jcr_quartile = _official_value(official_rank, "sci")
    metric.cas_quartile = _official_value(official_rank, "sciUp")
    metric.cas_subject = _pick(payload, "subject", "casSubject", "category", "discipline")
    metric.journal_level = _pick(payload, "level", "journalLevel", "rank")
    metric.raw_payload = payload
    return metric


def find_journal_metric(db: Session, journal: str | None, issn: str | None = None, eissn: str | None = None) -> JournalMetric | None:
    if issn:
        metric = db.scalar(select(JournalMetric).where(JournalMetric.issn == issn))
        if metric:
            return metric
    if eissn:
        metric = db.scalar(select(JournalMetric).where(JournalMetric.eissn == eissn))
        if metric:
            return metric
    if journal:
        return db.scalar(select(JournalMetric).where(JournalMetric.journal_name == journal))
    return None


def _pick(payload: Any, *keys: str) -> str | None:
    if isinstance(payload, dict):
        for key in keys:
            value = payload.get(key)
            if value is not None and value != "":
                return str(value)
        for value in payload.values():
            found = _pick(value, *keys)
            if found:
                return found
    elif isinstance(payload, list):
        for item in payload:
            found = _pick(item, *keys)
            if found:
                return found
    return None


def _official_value(official_rank: Any, key: str) -> str | None:
    if not isinstance(official_rank, dict):
        return None
    for group in ("select", "all"):
        values = official_rank.get(group)
        if isinstance(values, dict):
            value = values.get(key)
            if value is not None and value != "":
                return str(value)
    return None
