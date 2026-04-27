from typing import Any

import httpx


class EasyScholarClient:
    def __init__(self, api_url: str | None, api_key: str) -> None:
        self.api_url = (api_url or "https://www.easyscholar.cc/open/getPublicationRank").rstrip("/")
        self.api_key = api_key

    async def lookup_journal(self, journal: str | None, issn: str | None = None) -> dict[str, Any] | None:
        if not journal:
            return None
        params = {"secretKey": self.api_key, "publicationName": journal}
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.get(self.api_url, params=params)
            response.raise_for_status()
            return response.json()
