# Paper Catch 使用说明

Paper Catch 是一个论文自动检索和同步工具，支持 **PubMed** 和 **Web of Science** 两种论文来源。你可以创建固定检索任务，系统会按条件检索论文，保存结果，使用 EasyScholar 补充期刊信息，并在发现新论文时发送邮件提醒。

适合的使用场景：

- 定期追踪某个作者的新论文。
- 定期追踪某个主题、标题关键词或期刊的新论文。
- 把 PubMed / WoS 的检索任务保存下来，后续一键同步。
- 自动邮件提醒新增结果。
- 导出 CSV / XLSX 方便整理。

## 目录结构

```text
paper-catch/
├─ backend/          FastAPI 后端
├─ frontend/         React 前端
├─ data/             SQLite 数据库和导出数据
├─ docs/             前端/接口说明
├─ scripts/          辅助启动脚本
└─ README.md         使用说明
```

## 功能概览

- **PubMed 检索**：默认使用 NCBI E-utilities，不填 API Key 也可以使用。
- **Web of Science 检索**：支持填写自己的 WoS API URL 和 API Key。
- **可视化检索条件**：支持作者、主题、标题、期刊、年份、DOI 等字段。
- **Raw Query**：高级用户可以直接填写 PubMed 或 WoS 原始检索式。
- **统一生成 Query**：前端填写结构化条件，后端自动生成对应来源的检索式。
- **手动同步**：点击任务右侧播放按钮即可同步。
- **自动同步**：支持每天、每周、每月或 Cron 表达式。
- **邮件通知**：发现新论文时自动发送邮件。
- **EasyScholar 增强**：可用 EasyScholar Key 补充 `sciUp` 和 `sciif`。
- **导出结果**：支持 CSV 和 XLSX。

## 环境要求

| 工具 | 建议版本 |
| --- | --- |
| Python | 3.10 或更高 |
| Node.js | 18 或更高 |
| npm | 随 Node.js 安装 |

## 第一次启动

需要同时启动后端和前端。建议打开两个 PowerShell 窗口。

### 0. 创建 `.env`

仓库不会包含 `.env`，因为里面可能放邮箱发送开关和本地数据库路径。第一次使用时，请在项目根目录手动新建：

```text
D:\codex\paper-catch\.env
```

文件内容可以直接写成：

```text
DATABASE_URL=sqlite:///D:/codex/paper-catch/data/paper_catch.db
CORS_ORIGINS=["http://localhost:3000","http://localhost:5173"]
EMAIL_DRY_RUN=true
```

说明：

- `DATABASE_URL` 是本地 SQLite 数据库位置。
- `CORS_ORIGINS` 是允许访问后端的前端地址。
- `EMAIL_DRY_RUN=true` 表示邮件测试不真实发送，只检查流程。
- 如果要真实发送邮件，把它改成：

```text
EMAIL_DRY_RUN=false
```

修改 `.env` 后需要重启后端。

### 1. 启动后端

```powershell
cd D:\codex\paper-catch\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

看到类似下面内容说明后端启动成功：

```text
Uvicorn running on http://127.0.0.1:8000
```

后端 API 文档地址：

```text
http://127.0.0.1:8000/docs
```

### 2. 启动前端

另开一个 PowerShell 窗口：

```powershell
cd D:\codex\paper-catch\frontend
npm install
npm run dev
```

看到类似下面内容说明前端启动成功：

```text
Local: http://localhost:5173/
```

然后打开浏览器访问：

```text
http://localhost:5173
```

## 第二次以后启动

依赖安装过之后，不需要每次重新安装。

最简单的方式是双击项目根目录里的：

```text
start-paper-catch.bat
```

这个脚本会自动：

1. 检查后端虚拟环境，不存在就创建并安装依赖。
2. 检查前端依赖，不存在就执行 `npm install`。
3. 清理旧的 8000 / 5173 端口进程，避免连接到旧服务。
4. 启动后端服务。
5. 启动前端服务。
6. 自动打开浏览器访问 `http://127.0.0.1:5173`。

使用过程中不要关闭弹出的后端和前端命令行窗口。关闭窗口后服务也会停止。

后端：

```powershell
cd D:\codex\paper-catch\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

前端：

```powershell
cd D:\codex\paper-catch\frontend
npm run dev
```

也可以双击项目根目录的 `start.html`。它会自动尝试打开：

```text
http://127.0.0.1:5173
```

注意：HTML 文件只能打开网页，不能替你启动后端和前端服务。如果页面提示服务未启动，请先按上面的命令启动后端和前端。

## 首次使用流程

推荐按这个顺序操作：

```text
打开网页 -> 系统设置 -> 创建检索任务 -> 预览 Query -> 保存任务 -> 手动同步 -> 查看论文
```

## 系统设置

进入左侧菜单的 **系统设置**。

### PubMed 设置

PubMed 是默认推荐来源，因为不需要机构权限。

你可以这样填：

- **E-utilities 地址**：可以留空。
- **NCBI API Key**：可以留空。
- **启用**：保持勾选。

如果留空，后端默认使用：

```text
https://eutils.ncbi.nlm.nih.gov/entrez/eutils
```

如果你有 NCBI API Key，可以填入。它不是必须项，只是可以提高请求额度。

### Web of Science 设置

只有你有 WoS API 权限时才需要配置。

需要填写：

- **API 地址**：你的 WoS API URL。
- **API 密钥**：你的 WoS API Key。
- **启用**：使用 WoS 任务时勾选。

如果没有 WoS API，可以完全不填，直接使用 PubMed。

### EasyScholar 设置

如果你有 EasyScholar 密钥，可以填写：

- **API 密钥**：EasyScholar Key。
- **启用**：勾选。

它用于补充 SCI 升级版分区和影响因子。没有密钥也不影响 PubMed / WoS 基础检索。

保存后可以点击 **测试 EasyScholar**。默认测试期刊名是 `Nature`，也可以自己输入其他期刊名。测试成功说明密钥和接口可以正常查询。

### 邮件设置

邮件配置只需要三个信息：

- **发件邮箱**
- **发件邮箱授权码**
- **收件邮箱**

注意：授权码不是邮箱网页登录密码。QQ、163、126、Outlook、Gmail 等邮箱通常需要在邮箱设置中开启 SMTP，并生成授权码或应用专用密码。

默认 `.env` 里建议先写：

```text
EMAIL_DRY_RUN=true
```

这表示测试邮件不会真实发送，只会检查配置流程。需要真实发送时，在项目根目录修改 `.env`：

```text
EMAIL_DRY_RUN=false
```

然后重启后端。

## 创建检索任务

进入 **检索任务** 页面，点击 **新建任务**。

### 基本信息

需要填写：

- **任务名称**：例如 `Zhang San Cancer Papers`
- **描述**：可选，例如 `追踪张三关于肿瘤免疫的新论文`
- **检索来源**：
  - `PubMed`：推荐默认选择。
  - `Web of Science`：需要已配置 WoS API。

## Query Builder 使用方法

Query Builder 是给不熟悉检索语法的人用的。你只需要选择字段、匹配方式并输入内容。

常用字段：

| 字段 | 含义 | PubMed 对应 |
| --- | --- | --- |
| author | 作者 | `[Author]` |
| topic | 主题 | `[Title/Abstract]` |
| title | 标题 | `[Title]` |
| journal | 期刊 | `[Journal]` |
| doi | DOI | `[DOI]` |
| year | 年份 | `[Date - Publication]` |
| document_type | 文献类型 | `[Publication Type]` |
| custom | 自定义片段 | 原样插入 |

常用匹配方式：

| operator | 含义 |
| --- | --- |
| any | 多个值之间用 OR |
| all | 多个值之间用 AND |
| exact | 精确短语 |
| contains | 当前等同 any |
| range | 范围，常用于年份 |
| raw | 自定义原始片段 |

### 示例 1：追踪某作者

条件：

```text
author any Zhang San, S. Zhang, San Zhang
```

PubMed 会生成类似：

```text
("Zhang San"[Author] OR "S. Zhang"[Author] OR "San Zhang"[Author])
```

### 示例 2：作者 + 主题

条件：

```text
author any Zhang San, S. Zhang
topic any cancer, immunotherapy
```

逻辑选择 `AND`。

PubMed 会生成类似：

```text
(("Zhang San"[Author] OR "S. Zhang"[Author]) AND ("cancer"[Title/Abstract] OR "immunotherapy"[Title/Abstract]))
```

### 示例 3：作者 + 主题 + 年份

条件：

```text
author any Zhang San
topic any cancer
year range 2021 - 2026
```

PubMed 会生成类似：

```text
("Zhang San"[Author] AND "cancer"[Title/Abstract] AND ("2021"[Date - Publication] : "2026"[Date - Publication]))
```

### 示例 4：Web of Science

同样的条件，如果来源选择 Web of Science，会生成 WoS 语法：

```text
(AU=("Zhang San") AND TS=("cancer") AND PY=(2021-2026))
```

## Raw Query 高级模式

如果你熟悉 PubMed 或 WoS 语法，可以切换到 **原始查询**。

PubMed 示例：

```text
"Zhang San"[Author] AND "cancer"[Title/Abstract] AND ("2021"[Date - Publication] : "2026"[Date - Publication])
```

Web of Science 示例：

```text
AU=("Zhang San") AND TS=("cancer") AND PY=(2021-2026)
```

Raw Query 会被后端原样使用，不再自动转换。

## 预览 Query

保存任务前，建议点击 **预览查询语句**。

它会显示最终用于检索的 query。你可以检查：

- 作者名是否正确。
- AND / OR 是否符合预期。
- 年份范围是否正确。
- PubMed / WoS 语法是否符合当前来源。

## 任务选项

新建任务时可以选择：

- **启用任务**：关闭后不会自动同步。
- **自动同步**：开启后按设定时间自动运行。
- **发现新论文时邮件通知**：有新增论文时发邮件。
- **使用 EasyScholar 补充期刊分区**：需要已配置 EasyScholar Key。

## 自动同步时间

开启 **自动同步** 后，可以选择：

### 每天

例如每天 09:00：

```text
每天 09:00
```

### 每周

例如每周一 09:00：

```text
每周一 09:00
```

### 每月

例如每月 1 日 09:00：

```text
每月 1 日 09:00
```

### Cron

例如每周一 09:00：

```text
0 9 * * 1
```

## 手动同步

进入 **检索任务** 页面。

每个任务右侧有一个播放按钮。点击后会把任务加入后台同步。

同步完成后，可以进入：

- **论文列表**：查看论文。
- **同步日志**：查看成功、失败、错误信息。

## 查看论文

进入 **论文列表** 页面。

支持筛选：

- 关键词
- 期刊名称
- 年份

论文会显示：

- 标题
- 作者，列表中会简短显示，鼠标放上去可以看到完整作者列表
- 期刊
- 发表日期，优先精确到月份，例如 `2026-04`
- PMID
- DOI
- 引用数
- SCI 升级版分区，即 EasyScholar `officialRank.all/select.sciUp`
- 期刊 IF，即 EasyScholar `officialRank.all/select.sciif`

如果论文有 DOI，点击标题会打开 DOI 链接。

论文列表右上角还有两个维护按钮：

- **更新期刊信息**：对已有论文重新调用 EasyScholar，补充 `sciUp` 和 `sciif`。
- **清空论文**：清空论文列表，不删除检索任务和同步记录。

如果 EasyScholar 测试成功但论文列表没有 IF，通常是因为已有论文是在配置 EasyScholar 之前同步的，或者测试的期刊和论文列表里的期刊不是同一个。点击 **更新期刊信息**，或者重新同步任务即可补充。

## 导出论文

在 **论文列表** 页面右上角可以导出：

- CSV
- XLSX

导出字段包括：

- title
- authors
- journal
- year
- published_date
- doi
- wos_id
- pmid
- pmcid
- source
- citation_count

## 同步日志

进入 **同步日志** 页面可以查看：

- 任务 ID
- 同步来源
- 同步状态
- 开始时间
- 结束时间
- 找到论文数
- 新增论文数
- 更新论文数
- 错误信息

如果同步失败，优先看错误信息。

如果想清理历史同步记录，可以点击页面右上角 **清空记录**。这个操作只会删除同步日志，不会删除已经保存的论文。

常见原因：

- WoS API URL 或 Key 错误。
- 网络无法访问 PubMed。
- EasyScholar Key 错误。
- 邮箱授权码错误。
- Query 写法不正确。

## 推荐使用方式

如果你没有 WoS API，推荐这样使用：

1. 系统设置里 PubMed 保持默认。
2. 新建任务时来源选择 PubMed。
3. 用 Query Builder 填作者、主题、年份。
4. 点击预览 Query。
5. 保存任务。
6. 点击播放按钮手动同步。
7. 确认结果正常后，再开启自动同步和邮件通知。

如果你有 WoS API：

1. 系统设置里填写 WoS API URL 和 API Key。
2. 新建任务时来源选择 Web of Science。
3. 用 Query Builder 或 Raw Query 配置检索式。
4. 预览 Query 后保存并同步。

## 常见问题

### 1. PubMed 必须填写 API Key 吗？

不需要。PubMed 默认可以直接检索。API Key 是可选项。

### 2. WoS 不填可以用吗？

可以，只要你使用 PubMed 任务即可。只有选择 Web of Science 来源时才需要 WoS API。

### 3. 为什么邮件测试成功但没收到邮件？

先检查 `.env`：

```text
EMAIL_DRY_RUN=false
```

如果仍然收不到，检查邮箱是否开启 SMTP，以及授权码是否正确。

### 4. 为什么没有新论文邮件？

只有“本次同步发现数据库里没有的新论文”时才会发送邮件。如果都是旧论文，不会重复提醒。

### 5. EasyScholar 不配置会怎样？

不会影响论文检索，只是不会补充期刊分区、影响因子等信息。

### 5.1. 怎么确认 EasyScholar 可以用？

进入系统设置，保存 EasyScholar API Key 后，输入一个测试期刊名，例如 `Nature`，点击 **测试 EasyScholar**。如果提示测试成功，就说明后端可以正常访问 EasyScholar。

### 6. 修改任务后需要重启后端吗？

不需要。任务保存后会自动更新定时同步配置。

### 7. 数据保存在哪里？

默认保存在：

```text
D:\codex\paper-catch\data\paper_catch.db
```

这是 SQLite 数据库文件。

## 开发者说明

后端主要文件：

```text
backend/app/services/query_builder.py     生成 PubMed / WoS query
backend/app/services/pubmed_client.py     PubMed 检索和解析
backend/app/services/wos_client.py        WoS 检索和解析
backend/app/services/sync_service.py      同步、去重、邮件通知
backend/app/models/entities.py            数据库模型
```

前端主要文件：

```text
frontend/src/pages/Settings.tsx           系统设置
frontend/src/pages/TaskEditor.tsx         任务编辑和 Query Builder
frontend/src/pages/Tasks.tsx              任务列表
frontend/src/pages/Papers.tsx             论文列表
frontend/src/pages/SyncJobs.tsx           同步日志
```

接口说明：

```text
docs/frontend-api.md
```
