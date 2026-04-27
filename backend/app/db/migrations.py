from sqlalchemy import text

from app.db.session import engine


def run_lightweight_migrations() -> None:
    """Keep the SQLite MVP schema usable without introducing Alembic yet."""
    with engine.begin() as conn:
        search_columns = _columns(conn, "search_tasks")
        if "source" not in search_columns:
            conn.execute(text("ALTER TABLE search_tasks ADD COLUMN source VARCHAR(50) DEFAULT 'pubmed'"))

        paper_columns = _columns(conn, "papers")
        if "pmid" not in paper_columns:
            conn.execute(text("ALTER TABLE papers ADD COLUMN pmid VARCHAR(255)"))
        if "pmcid" not in paper_columns:
            conn.execute(text("ALTER TABLE papers ADD COLUMN pmcid VARCHAR(255)"))
        if "published_date" not in paper_columns:
            conn.execute(text("ALTER TABLE papers ADD COLUMN published_date VARCHAR(20)"))


def _columns(conn, table_name: str) -> set[str]:
    rows = conn.execute(text(f"PRAGMA table_info({table_name})")).mappings().all()
    return {row["name"] for row in rows}
