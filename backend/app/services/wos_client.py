from typing import Any

import httpx


class WosClient:
    def __init__(self, api_url: str, api_key: str) -> None:
        self.api_url = api_url.rstrip("/")
        self.api_key = api_key

    async def search(self, query: str, limit: int = 50) -> list[dict[str, Any]]:
        headers = {"X-ApiKey": self.api_key, "Accept": "application/json"}
        params = {"databaseId": "WOS", "usrQuery": query, "count": limit, "firstRecord": 1}
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.get(self.api_url, headers=headers, params=params)
            response.raise_for_status()
            payload = response.json()
        return normalize_wos_records(payload)


def normalize_wos_records(payload: dict[str, Any]) -> list[dict[str, Any]]:
    records = payload.get("Data", {}).get("Records", {}).get("records", {}).get("REC", [])
    if isinstance(records, dict):
        records = [records]

    normalized: list[dict[str, Any]] = []
    for record in records:
        static = record.get("static_data", {})
        summary = static.get("summary", {})
        titles = summary.get("titles", {}).get("title", [])
        if isinstance(titles, dict):
            titles = [titles]
        title = _find_title(titles, "item") or _find_title(titles, "source")
        journal = _find_title(titles, "source")
        names = summary.get("names", {}).get("name", [])
        if isinstance(names, dict):
            names = [names]
        authors = [n.get("full_name") for n in names if n.get("full_name")]
        pub_info = summary.get("pub_info", {})
        year = _safe_int(pub_info.get("pubyear"))
        month = str(pub_info.get("pubmonth") or "").strip()
        ids = static.get("item", {}).get("ids", {}).get("identifier", [])
        if isinstance(ids, dict):
            ids = [ids]
        normalized.append(
            {
                "title": title or "Untitled",
                "authors": authors,
                "journal": journal,
                "year": year,
                "published_date": _published_date(year, month),
                "doi": _find_identifier(ids, "doi"),
                "wos_id": record.get("UID"),
                "raw_payload": record,
            }
        )
    return normalized


def _find_title(titles: list[dict[str, Any]], kind: str) -> str | None:
    for title in titles:
        if title.get("type") == kind:
            return title.get("content")
    return None


def _find_identifier(ids: list[dict[str, Any]], kind: str) -> str | None:
    for identifier in ids:
        if identifier.get("type", "").lower() == kind:
            return identifier.get("value")
    return None


def _safe_int(value: Any) -> int | None:
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _published_date(year: int | None, month: str) -> str | None:
    if not year:
        return None
    if month.isdigit() and 1 <= int(month) <= 12:
        return f"{year}-{int(month):02d}"
    return str(year)
