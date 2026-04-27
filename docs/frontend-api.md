# Paper Catch 前端对接说明

后端基础地址：

```text
http://127.0.0.1:8000/api
```

## 配置接口

保存 PubMed 配置：

`PUT /settings/providers/pubmed`

```json
{
  "provider_name": "pubmed",
  "api_url": null,
  "api_key": "",
  "enabled": true
}
```

PubMed 的 `api_url` 和 `api_key` 都可以留空。后端默认使用 NCBI E-utilities。

保存 Web of Science 配置：

`PUT /settings/providers/wos`

```json
{
  "provider_name": "wos",
  "api_url": "https://your-wos-api-url",
  "api_key": "your-wos-api-key",
  "enabled": true
}
```

保存 EasyScholar 配置：

`PUT /settings/providers/easyscholar`

```json
{
  "provider_name": "easyscholar",
  "api_url": null,
  "api_key": "your-easyscholar-key",
  "enabled": true
}
```

测试 EasyScholar：

```text
POST /settings/providers/easyscholar/test?journal=Nature
```

响应会返回 EasyScholar 原始结果，前端只需要根据 200 / 非 200 判断是否成功。

保存邮件配置：

`PUT /settings/email`

```json
{
  "sender_email": "email-a@qq.com",
  "sender_auth_code": "email-auth-code",
  "receiver_email": "email-b@qq.com",
  "enabled": true
}
```

测试邮件：

`POST /settings/email/test`

## Query Builder

支持字段：

```text
author
topic
title
journal
organization
address
doi
year
document_type
research_area
orcid
researcher_id
custom
```

支持 operator：

```text
any
all
exact
contains
range
raw
```

预览 Query：

`POST /tasks/preview-query`

```json
{
  "source": "pubmed",
  "query_builder": {
    "logic": "AND",
    "rules": [
      {
        "field": "author",
        "operator": "any",
        "values": ["Zhang San", "S. Zhang"]
      },
      {
        "field": "topic",
        "operator": "any",
        "values": ["cancer"]
      },
      {
        "field": "year",
        "operator": "range",
        "from_value": 2021,
        "to_value": 2026
      }
    ]
  },
  "raw_query": null
}
```

响应示例：

```json
{
  "generated_query": "((\"Zhang San\"[Author] OR \"S. Zhang\"[Author]) AND \"cancer\"[Title/Abstract] AND (\"2021\"[Date - Publication] : \"2026\"[Date - Publication]))"
}
```

如果 `source` 为 `wos`，同样的结构会生成 WoS 语法。

高级 Raw Query 示例：

```json
{
  "source": "pubmed",
  "query_builder": null,
  "raw_query": "\"Zhang San\"[Author] AND \"cancer\"[Title/Abstract]"
}
```

## 检索任务

创建任务：

`POST /tasks`

```json
{
  "name": "Zhang San Cancer Papers",
  "description": "追踪 Zhang San 的肿瘤相关论文",
  "source": "pubmed",
  "query_builder": {
    "logic": "AND",
    "rules": [
      {
        "field": "author",
        "operator": "any",
        "values": ["Zhang San", "S. Zhang"]
      },
      {
        "field": "topic",
        "operator": "any",
        "values": ["cancer"]
      }
    ]
  },
  "raw_query": null,
  "enabled": true,
  "auto_sync_enabled": true,
  "schedule": {
    "type": "daily",
    "time": "09:00"
  },
  "notify_on_new_results": true,
  "enrich_with_easyscholar": true
}
```

常用接口：

```text
GET    /tasks
GET    /tasks/{task_id}
POST   /tasks
PUT    /tasks/{task_id}
DELETE /tasks/{task_id}
```

## 同步

```text
POST /sync/tasks/{task_id}?limit=50
POST /sync/tasks/{task_id}/background?limit=50
GET  /sync/jobs
GET  /sync/jobs/{job_id}
DELETE /sync/jobs
```

`DELETE /sync/jobs` 只清空同步日志，不删除论文数据。

## 论文列表和导出

```text
GET /papers?keyword=graph&journal=Nature&year=2024&limit=100&offset=0
POST /papers/enrich-journals
DELETE /papers
GET /export/csv
GET /export/xlsx
```

`DELETE /papers` 只清空论文列表和任务-论文关联，不删除检索任务和同步记录。

`POST /papers/enrich-journals` 使用已保存的 EasyScholar Key 给已有论文批量补充期刊信息。前端只展示 EasyScholar `officialRank` 中的 `sciif` 和 `sciUp`。

论文字段现在包含：

```text
source
wos_id
pmid
pmcid
doi
impact_factor
jcr_quartile
cas_quartile
journal_level
published_date
```
