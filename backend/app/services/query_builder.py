from app.schemas.common import QueryGroup, QueryRule


WOS_FIELD_MAP = {
    "author": "AU",
    "topic": "TS",
    "title": "TI",
    "journal": "SO",
    "organization": "OG",
    "address": "AD",
    "doi": "DO",
    "year": "PY",
    "document_type": "DT",
    "research_area": "SU",
    "orcid": "AI",
    "researcher_id": "AI",
}

PUBMED_FIELD_MAP = {
    "author": "Author",
    "topic": "Title/Abstract",
    "title": "Title",
    "journal": "Journal",
    "organization": "Affiliation",
    "address": "Affiliation",
    "doi": "DOI",
    "document_type": "Publication Type",
    "research_area": "MeSH Terms",
    "orcid": "Author Identifier",
    "researcher_id": "Author Identifier",
}


def generate_query(
    query_builder: QueryGroup | None = None,
    raw_query: str | None = None,
    source: str = "pubmed",
) -> str:
    if raw_query and raw_query.strip():
        return raw_query.strip()
    if not query_builder:
        raise ValueError("query_builder or raw_query is required")
    if source == "wos":
        query = _render_group(query_builder, source="wos")
    elif source == "pubmed":
        query = _render_group(query_builder, source="pubmed")
    else:
        raise ValueError(f"Unsupported search source: {source}")
    if not query:
        raise ValueError("query_builder has no valid rules")
    return query


def _render_group(group: QueryGroup, source: str) -> str:
    rendered: list[str] = []
    for item in group.rules:
        if isinstance(item, QueryGroup):
            text = _render_group(item, source)
        else:
            text = _render_rule(item, source)
        if text:
            rendered.append(text)
    if not rendered:
        return ""
    joiner = f" {group.logic} "
    if group.logic == "NOT":
        joiner = " NOT "
    return f"({joiner.join(rendered)})" if len(rendered) > 1 else rendered[0]


def _render_rule(rule: QueryRule, source: str) -> str:
    if rule.field == "custom" or rule.operator == "raw":
        return f"({rule.raw_query.strip()})" if rule.raw_query and rule.raw_query.strip() else ""

    if source == "pubmed":
        return _render_pubmed_rule(rule)

    field = WOS_FIELD_MAP[rule.field]
    if rule.operator == "range":
        if rule.from_value is None or rule.to_value is None:
            return ""
        return f"{field}=({rule.from_value}-{rule.to_value})"

    values = [_quote(v) for v in rule.values if v and v.strip()]
    if not values:
        return ""

    if rule.operator in {"any", "contains"}:
        return f'{field}=({" OR ".join(values)})'
    if rule.operator == "all":
        return f'{field}=({" AND ".join(values)})'
    if rule.operator == "exact":
        return f"{field}=({values[0]})" if len(values) == 1 else f'{field}=({" OR ".join(values)})'
    return ""


def _quote(value: str) -> str:
    escaped = value.strip().replace('"', '\\"')
    return f'"{escaped}"'


def _render_pubmed_rule(rule: QueryRule) -> str:
    if rule.operator == "range":
        if rule.from_value is None or rule.to_value is None:
            return ""
        return f'("{rule.from_value}"[Date - Publication] : "{rule.to_value}"[Date - Publication])'

    field = PUBMED_FIELD_MAP.get(rule.field)
    if not field:
        return ""

    values = [v.strip().replace('"', '\\"') for v in rule.values if v and v.strip()]
    if not values:
        return ""

    terms = [f'"{value}"[{field}]' for value in values]
    if rule.operator in {"any", "contains"}:
        return f'({" OR ".join(terms)})' if len(terms) > 1 else terms[0]
    if rule.operator == "all":
        return f'({" AND ".join(terms)})' if len(terms) > 1 else terms[0]
    if rule.operator == "exact":
        return terms[0] if len(terms) == 1 else f'({" OR ".join(terms)})'
    return ""
