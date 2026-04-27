from io import BytesIO, StringIO

import pandas as pd
from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Paper

router = APIRouter()


@router.get("/csv")
def export_csv(db: Session = Depends(get_db)):
    rows = _paper_rows(db)
    buffer = StringIO()
    pd.DataFrame(rows).to_csv(buffer, index=False)
    return Response(
        content=buffer.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=paper-catch.csv"},
    )


@router.get("/xlsx")
def export_xlsx(db: Session = Depends(get_db)):
    rows = _paper_rows(db)
    buffer = BytesIO()
    with pd.ExcelWriter(buffer, engine="openpyxl") as writer:
        pd.DataFrame(rows).to_excel(writer, index=False, sheet_name="papers")
    return Response(
        content=buffer.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=paper-catch.xlsx"},
    )


def _paper_rows(db: Session) -> list[dict]:
    papers = db.scalars(select(Paper).order_by(Paper.year.desc().nullslast(), Paper.id.desc())).all()
    return [
        {
            "title": p.title,
            "authors": "; ".join(p.authors or []),
            "journal": p.journal,
            "year": p.year,
            "published_date": p.published_date,
            "doi": p.doi,
            "wos_id": p.wos_id,
            "pmid": p.pmid,
            "pmcid": p.pmcid,
            "source": p.source,
            "citation_count": p.citation_count,
        }
        for p in papers
    ]
