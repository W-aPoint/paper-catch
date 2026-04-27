from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


LogicOperator = Literal["AND", "OR", "NOT"]
RuleField = Literal[
    "author",
    "topic",
    "title",
    "journal",
    "organization",
    "address",
    "doi",
    "year",
    "document_type",
    "research_area",
    "orcid",
    "researcher_id",
    "custom",
]
RuleOperator = Literal["any", "all", "exact", "contains", "range", "raw"]
SearchSource = Literal["pubmed", "wos"]


class QueryRule(BaseModel):
    field: RuleField
    operator: RuleOperator = "any"
    values: list[str] = Field(default_factory=list)
    from_value: int | str | None = None
    to_value: int | str | None = None
    raw_query: str | None = None


class QueryGroup(BaseModel):
    logic: LogicOperator = "AND"
    rules: list[QueryRule | QueryGroup] = Field(default_factory=list)


QueryGroup.model_rebuild()


class ProviderSettingIn(BaseModel):
    provider_name: Literal["pubmed", "wos", "easyscholar"]
    api_url: str | None = None
    api_key: str | None = None
    enabled: bool = True


class ProviderSettingOut(ProviderSettingIn):
    model_config = ConfigDict(from_attributes=True)

    id: int
    updated_at: datetime


class EmailSettingIn(BaseModel):
    sender_email: EmailStr
    sender_auth_code: str = ""
    receiver_email: EmailStr
    enabled: bool = True


class EmailSettingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sender_email: str
    receiver_email: str
    enabled: bool
    has_sender_auth_code: bool = False
    updated_at: datetime


class SearchTaskIn(BaseModel):
    name: str
    description: str | None = None
    source: SearchSource = "pubmed"
    query_builder: QueryGroup | None = None
    raw_query: str | None = None
    enabled: bool = True
    auto_sync_enabled: bool = False
    schedule: dict[str, Any] | None = None
    notify_on_new_results: bool = True
    enrich_with_easyscholar: bool = True


class SearchTaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    source: str
    query_builder: dict
    raw_query: str | None
    generated_query: str
    enabled: bool
    auto_sync_enabled: bool
    schedule: dict[str, Any] | None
    notify_on_new_results: bool
    enrich_with_easyscholar: bool
    created_at: datetime
    updated_at: datetime


class QueryPreviewIn(BaseModel):
    source: SearchSource = "pubmed"
    query_builder: QueryGroup | None = None
    raw_query: str | None = None


class QueryPreviewOut(BaseModel):
    generated_query: str


class PaperOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    authors: list[str] | None
    journal: str | None
    issn: str | None
    eissn: str | None
    year: int | None
    published_date: str | None = None
    doi: str | None
    wos_id: str | None
    pmid: str | None
    pmcid: str | None
    source: str
    citation_count: int | None
    impact_factor: str | None = None
    jcr_quartile: str | None = None
    cas_quartile: str | None = None
    journal_level: str | None = None
    created_at: datetime
    updated_at: datetime


class SyncJobOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    task_id: int | None
    task_name: str | None = None
    job_type: str
    status: str
    generated_query: str | None
    started_at: datetime
    finished_at: datetime | None
    total_found: int
    total_saved: int
    total_new: int
    total_updated: int
    error_message: str | None
