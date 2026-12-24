# Skill Catalog

38 skills organized by domain. Each is tagged by workload and installed on selection. The CLI installs each skill directory (reference files included) under `~/.kiro/skills/`, the IDE under the workspace `.kiro/skills/`. Kiro loads a skill on demand when its description matches (progressive), and `/skill-name` invokes it directly.

v7.0.0 removed 26 skills that Kiro or the current models already cover: general language, framework, testing, ML, and writing knowledge (python/rust patterns and testing, frontend-patterns, e2e-testing, deployment-patterns, pytorch-patterns, mle-workflow, article-writing and others), skills that restate Kiro features (agentic-loops for `/goal` and review loops, deep-research next to the `deep-researcher` agent and the built-in web tools), and skills whose dependency is gone or not Kiro-shaped (lessons-learned's removed hook and command, documentation-lookup's Context7 MCP that the CLI tier does not install, security-scan's Claude Code config scanner, the duplicate mcp-server-patterns). The installer moves them out of an existing install into `.harness-retired-*/`.

## Infrastructure

| Skill | Description |
|-------|-------------|
| docker-patterns | Dockerfile and Compose patterns, container security; stops before `docker compose down -v`, `volume rm`, `system prune` |
| infra-version-currency | Resolve and pin the latest EKS, MSK, Terraform, image, and Helm versions before provisioning |
| terraform-deployment | Greenfield Terraform version pinning, lock file, fmt → validate → plan → apply gate |

## Cloud / Data Engineering

| Skill | Description |
|-------|-------------|
| aws-cloud | AWS service usage, IAM least-privilege, service selection, cost guardrails |
| aws-sdk-patterns | boto3/aioboto3, AWS SDK for JS v3, AWS CLI v2 (credentials, retries, pagination, errors) |
| aws-bedrock | Amazon Bedrock Converse/InvokeModel, agents, knowledge bases, guardrails |
| aws-lakehouse | S3 Tables, Apache Iceberg, Athena, Spark on EMR/Glue lakehouse |
| aws-etl-cdc | Choose DMS/Glue/Kinesis/MSK/Flink/zero-ETL by transform type; CDC patterns |
| aws-finops | Cost Explorer, Budgets, Savings Plans vs RI, rightsizing, unit economics, showback/chargeback |
| log-data-offloading | Move RDBMS log and time-series data to S3 or OpenSearch (partitioning, ISM, tiering) |
| duckdb-patterns | DuckDB analytics, Parquet/Iceberg querying without a cluster |
| python-data-analysis | pandas/polars/DuckDB data analysis workflows |

## Databases (NoSQL & analytics)

RDBMS design and migration skills live in the separate easy-rdbms plugin.

| Skill | Description |
|-------|-------------|
| mongodb-guideline | MongoDB schema design, collection and index creation, sharding |
| mongodb-patterns | MongoDB runtime: aggregation, query/index usage, transactions, async pools |
| dynamodb-guideline | DynamoDB single-table design, GSI, capacity planning |
| clickhouse-io | ClickHouse analytics, MergeTree engines, materialized views |
| redis-patterns | Redis data structures, caching, locks, rate limiting; stops before `FLUSHALL`/`FLUSHDB`/bulk deletes |

## Backend

| Skill | Description |
|-------|-------------|
| fastapi-backend-best-practices | FastAPI project structure, async, domain modeling, API design, testing, security, deployment |
| prisma-patterns | Prisma ORM schema, queries, migrations; stops when `migrate dev` asks to reset the database |

## Frontend

| Skill | Description |
|-------|-------------|
| vite-patterns | Vite config, plugins, HMR, env vars, library mode, build optimization |
| liquid-glass-design | Apple Liquid Glass design system for SwiftUI, UIKit, and WidgetKit |
| frontend-slides | Animated HTML presentations, or PowerPoint converted to web |

## AI / LLM

| Skill | Description |
|-------|-------------|
| claude-api | Claude API: Messages, streaming, tool use, vision, extended thinking, batches, prompt caching, Agent SDK |
| foundation-models-on-device | Apple FoundationModels framework: on-device generation, `@Generable`, tool calling |
| mcp-builder | Scaffold and harden MCP servers: transport, tools/resources/prompts, input validation, Kiro registration |
| fable-mode | Running a Fable 5.2 session: session-only on approved profiles (never pinned), solo / orchestration / one-call final judge |

## Architecture & Operations

| Skill | Description |
|-------|-------------|
| drawio-diagram | draw.io diagrams on a grid with an MCP create → export → verify → edit loop |
| production-audit | Local-evidence production readiness audit before launch or after merge |
| gitignore-generator | Generate or update `.gitignore`; excludes agent config dirs (`.kiro/`, `.claude/`, `.codex/`) and secrets by default |

## Writing

| Skill | Description |
|-------|-------------|
| readme-rule | README top section: title, badges for tech actually used, one-line description, demo, Quick Start; sponsor badge only when the git remote owner is `teinam` |
| tech-writer | Write and edit Korean technical documents: remove translationese, hype, and ambiguity; add prerequisites, examples, consistent terms |
| humanize-korean | Humanize AI-written Korean text: detect and remove 86 AI-tell patterns across 10 categories, content unchanged (ported from im-not-ai v2.5.4) |
| humanize-writing | Cut AI tells and raise real quality in web and long-form writing (English/general companion to humanize-korean) |

## Documents & Deliverables

| Skill | Description |
|-------|-------------|
| pdf-generation | Create, fill, and extract PDFs: reportlab (data), WeasyPrint (HTML/CSS), pandoc+Typst (Markdown), pypdf/pdfplumber (read/forms) |
| pptx-generation | Native PowerPoint .pptx via python-pptx (or pptxgenjs); overflow and visual-QA gotchas encoded |
| docx-generation | Native Word .docx via python-docx / pandoc |
| xlsx-generation | Excel .xlsx via openpyxl / XlsxWriter / pandas; live formulas, recalculation, zero-error delivery |

## Specialty

| Skill | Description |
|-------|-------------|
| obsidian-plugin-develop | Obsidian plugin best practices, i18n, TypeScript/Chromium, release checklist |

## External Skills

Skills the harness does not vendor and installs from upstream instead: `security-audit` (Cloudflare), `archify`, `aws-architecture-diagram`, emil (UI polish and motion), the superpowers and obsidian bridge skills (including `test-driven-development` and `verification-before-completion`), and the easy-rdbms Power. Commands and rationale: [`plugins/README.md`](../../plugins/README.md).
