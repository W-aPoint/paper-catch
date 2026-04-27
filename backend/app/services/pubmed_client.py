from typing import Any
from xml.etree import ElementTree

import httpx


DEFAULT_EUTILS_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"


class PubMedClient:
    def __init__(self, api_url: str | None = None, api_key: str | None = None) -> None:
        self.api_url = (api_url or DEFAULT_EUTILS_URL).rstrip("/")
        self.api_key = api_key

    async def search(self, query: str, limit: int = 50) -> list[dict[str, Any]]:
        ids = await self._esearch(query, limit)
        if not ids:
            return []
        return await self._efetch(ids)

    async def _esearch(self, query: str, limit: int) -> list[str]:
        params = {
            "db": "pubmed",
            "term": query,
            "retmode": "json",
            "retmax": limit,
            "sort": "pub date",
        }
        if self.api_key:
            params["api_key"] = self.api_key
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.get(f"{self.api_url}/esearch.fcgi", params=params)
            response.raise_for_status()
            payload = response.json()
        return payload.get("esearchresult", {}).get("idlist", [])

    async def _efetch(self, pmids: list[str]) -> list[dict[str, Any]]:
        params = {
            "db": "pubmed",
            "id": ",".join(pmids),
            "retmode": "xml",
        }
        if self.api_key:
            params["api_key"] = self.api_key
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.get(f"{self.api_url}/efetch.fcgi", params=params)
            response.raise_for_status()
        root = ElementTree.fromstring(response.text)
        return [_normalize_article(article) for article in root.findall(".//PubmedArticle")]


def _normalize_article(article: ElementTree.Element) -> dict[str, Any]:
    medline = article.find("MedlineCitation")
    article_node = medline.find("Article") if medline is not None else None
    pubmed_data = article.find("PubmedData")

    pmid = _text(medline, "PMID") if medline is not None else None
    title = _text(article_node, "ArticleTitle") if article_node is not None else None
    journal_node = article_node.find("Journal") if article_node is not None else None
    journal = _text(journal_node, "Title")
    year = _extract_year(article_node)
    published_date = _extract_published_date(article_node)
    authors = _extract_authors(article_node)
    doi = _extract_article_id(pubmed_data, "doi")
    pmcid = _extract_article_id(pubmed_data, "pmc")
    abstract = _extract_abstract(article_node)
    keywords = [_join_text(keyword) for keyword in article.findall(".//KeywordList/Keyword")]

    return {
        "title": title or "Untitled",
        "authors": authors,
        "journal": journal,
        "issn": _text(journal_node, "ISSN"),
        "eissn": None,
        "year": year,
        "published_date": published_date,
        "doi": doi,
        "wos_id": None,
        "pmid": pmid,
        "pmcid": pmcid,
        "abstract": abstract,
        "keywords": [k for k in keywords if k],
        "source": "pubmed",
        "raw_payload": {"pmid": pmid},
    }


def _extract_authors(article_node: ElementTree.Element | None) -> list[str]:
    if article_node is None:
        return []
    authors: list[str] = []
    for author in article_node.findall(".//AuthorList/Author"):
        collective = _text(author, "CollectiveName")
        if collective:
            authors.append(collective)
            continue
        last = _text(author, "LastName")
        fore = _text(author, "ForeName") or _text(author, "Initials")
        name = " ".join(part for part in [fore, last] if part)
        if name:
            authors.append(name)
    return authors


def _extract_year(article_node: ElementTree.Element | None) -> int | None:
    if article_node is None:
        return None
    for path in [
        "Journal/JournalIssue/PubDate/Year",
        "ArticleDate/Year",
        "Journal/JournalIssue/PubDate/MedlineDate",
    ]:
        value = _text(article_node, path)
        if value:
            digits = "".join(ch for ch in value[:4] if ch.isdigit())
            if len(digits) == 4:
                return int(digits)
    return None


def _extract_published_date(article_node: ElementTree.Element | None) -> str | None:
    if article_node is None:
        return None
    year = _text(article_node, "Journal/JournalIssue/PubDate/Year") or _text(article_node, "ArticleDate/Year")
    month = _text(article_node, "Journal/JournalIssue/PubDate/Month") or _text(article_node, "ArticleDate/Month")
    if not year:
        medline = _text(article_node, "Journal/JournalIssue/PubDate/MedlineDate")
        if medline:
            year = "".join(ch for ch in medline[:4] if ch.isdigit())
    if not year:
        return None
    normalized_month = _normalize_month(month)
    return f"{year}-{normalized_month}" if normalized_month else str(year)


def _normalize_month(value: str | None) -> str | None:
    if not value:
        return None
    value = value.strip()[:3].lower()
    months = {
        "jan": "01",
        "feb": "02",
        "mar": "03",
        "apr": "04",
        "may": "05",
        "jun": "06",
        "jul": "07",
        "aug": "08",
        "sep": "09",
        "oct": "10",
        "nov": "11",
        "dec": "12",
    }
    if value.isdigit():
        month = int(value)
        if 1 <= month <= 12:
            return f"{month:02d}"
    return months.get(value)


def _extract_article_id(pubmed_data: ElementTree.Element | None, id_type: str) -> str | None:
    if pubmed_data is None:
        return None
    for article_id in pubmed_data.findall(".//ArticleIdList/ArticleId"):
        if article_id.attrib.get("IdType", "").lower() == id_type:
            return _join_text(article_id)
    return None


def _extract_abstract(article_node: ElementTree.Element | None) -> str | None:
    if article_node is None:
        return None
    parts = [_join_text(node) for node in article_node.findall(".//Abstract/AbstractText")]
    parts = [part for part in parts if part]
    return "\n".join(parts) if parts else None


def _text(node: ElementTree.Element | None, path: str) -> str | None:
    if node is None:
        return None
    found = node.find(path)
    return _join_text(found)


def _join_text(node: ElementTree.Element | None) -> str | None:
    if node is None:
        return None
    text = "".join(node.itertext()).strip()
    return text or None
