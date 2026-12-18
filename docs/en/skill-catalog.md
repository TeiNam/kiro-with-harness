# Skill Catalog

64 skills organized by domain (highlights below; the full set is tagged by workload and installed on selection). The CLI installs each skill directory (reference files included) under `~/.kiro/skills/`, the IDE under the workspace `.kiro/skills/`; Kiro loads a skill on demand when its description matches (progressive), and `/skill-name` invokes it directly.

## Infrastructure

| Skill | Description |
|-------|-------------|
| docker-patterns | Container patterns, multi-stage builds, compose best practices |
| deployment-patterns | Deployment strategies, blue-green, canary, rollback |
| video-editing | Video processing and editing automation |

## Cloud / Data Engineering

| Skill | Description |
|-------|-------------|
| aws-cloud | AWS service usage, IAM least-privilege, service selection, cost guardrails |
| aws-sdk-patterns | boto3/aioboto3, AWS SDK for JS v3, AWS CLI v2 (creds, retries, pagination, errors) |
| aws-bedrock | Amazon Bedrock Converse/InvokeModel, agents, knowledge bases, guardrails |
| aws-lakehouse | S3 Tables, Apache Iceberg, Athena, Spark on EMR/Glue lakehouse |
| aws-etl-cdc | Choose DMS/Glue/Kinesis/MSK/Flink/Zero-ETL by transform type; CDC patterns |
| aws-finops | Cost Explorer, Budgets, Savings Plans vs RI, rightsizing, unit economics, showback/chargeback (FinOps) |
| log-data-offloading | Move RDBMS log/time-series data to S3 or OpenSearch (partitioning, ISM, tiering) |
| infra-version-currency | Resolve/pin latest EKS/MSK/Terraform/image versions before provisioning |
| terraform-deployment | Greenfield Terraform version pinning, lock, fmt→validate→plan→apply gate |
| duckdb-patterns | DuckDB analytics, Parquet/Iceberg querying without a cluster |
| python-data-analysis | pandas/polars/DuckDB data analysis workflows |
| analysis-methodology | Analysis judgment layer: framing, technique selection, causal/experiment design, domain playbooks |

## Databases (NoSQL & analytics)

RDBMS design/migration skills (mysql-guideline, postgres-guideline, rdbms-naming, database-migrations) moved to the separate easy-rdbms plugin in v2.

| Skill | Description |
|-------|-------------|
| mongodb-guideline | MongoDB schema design, aggregation, sharding |
| mongodb-patterns | MongoDB runtime — aggregation, query/index usage, transactions, async pools |
| dynamodb-guideline | DynamoDB single-table design, GSI, capacity planning |
| clickhouse-io | ClickHouse analytics, MergeTree engines, materialized views |

## Backend Frameworks

| Skill | Description |
|-------|-------------|
| fastapi-backend-best-practices | FastAPI project structure, async, domain modeling, API design, testing, security, deployment |

## Frontend

| Skill | Description |
|-------|-------------|
| vite-patterns | Vite 6/7 config, plugins, HMR, env vars, library mode, build optimization |
| frontend-patterns | General frontend architecture, state management |
| liquid-glass-design | Apple Liquid Glass design system patterns |
| frontend-slides | Presentation/slide framework patterns |

## AI / LLM

| Skill | Description |
|-------|-------------|
| claude-api | Claude API integration, streaming, tool use |
| cost-aware-llm-pipeline | LLM cost optimization, caching, model routing |
| foundation-models-on-device | On-device model deployment, quantization, ONNX |
| pytorch-patterns | PyTorch training loops, data loading, distributed |
| ai-regression-testing | AI output regression testing, golden datasets |
| mle-workflow | Production ML engineering — data contracts, training, eval, deploy, monitor |

## Architecture

| Skill | Description |
|-------|-------------|
| architecture-decision-records | ADR templates, decision logging |
| mcp-server-patterns | MCP server implementation patterns |
| mcp-builder | Scaffold and harden MCP servers — transport, tools/resources/prompts, input validation, Kiro registration |
| codebase-onboarding | Codebase exploration, dependency mapping |

## Quality & Engineering

| Skill | Description |
|-------|-------------|
| agentic-loops | Loop engineering for Kiro `/goal`, review loops, DAG delegation; evidence-based completion |
| fable-mode | Running a Fable 5.2 session — session-only on approved profiles (never pinned), solo / orchestration / one-call final judge, official Fable 5.2 guidance |
| documentation-lookup | Documentation search and retrieval patterns |

## Workflow Skills

| Skill | Description |
|-------|-------------|
| security-scan | Automated security scanning patterns |
| e2e-testing | End-to-end testing strategies and frameworks |

## Writing & Research

| Skill | Description |
|-------|-------------|
| article-writing | Technical article structure, drafting, editing |
| readme-rule | README badge banner — badges only for tech actually used in the project; sponsor badge only when the git remote owner is `teinam` |
| humanize-korean | Humanize AI-written Korean text: detect and remove 86 AI-tell patterns across 10 categories, content unchanged. Includes quantitative shim, modality and vocabulary restoration, and change-rate gate scripts (ported from im-not-ai v2.5.4) |
| humanize-writing | Cut AI tells and raise real quality in web/long-form writing (English/general companion to humanize-korean) |
| content-engine | Content pipeline, scheduling, multi-platform |
| deep-research | Deep research methodology, source evaluation |
| crosspost | Cross-platform content distribution |

## Documents & Deliverables

| Skill | Description |
|-------|-------------|
| pdf-generation | Create/fill/extract PDFs — reportlab (data), WeasyPrint (HTML/CSS), pandoc+Typst (Markdown), pypdf/pdfplumber (read/forms) |
| pptx-generation | Native PowerPoint .pptx via python-pptx (or pptxgenjs); overflow + visual-QA gotchas encoded |
| docx-generation | Native Word .docx via python-docx / pandoc; DXA table widths, US Letter, styles |
| xlsx-generation | Excel .xlsx via openpyxl / XlsxWriter / pandas; live formulas, LibreOffice recalc, zero-error delivery |
| brand-guidelines | Apply brand colors, fonts, logo, and voice consistently across docs, decks, and web artifacts |

## Language-Specific Testing

| Skill | Description |
|-------|-------------|
| python-testing | pytest, fixtures, parametrize, coverage |
| rust-testing | Rust testing, property-based, integration |

## Language-Specific Patterns

| Skill | Description |
|-------|-------------|
| python-patterns | Python idioms, decorators, context managers |
| rust-patterns | Rust ownership, lifetimes, trait patterns |

## Specialty

| Skill | Description |
|-------|-------------|
| obsidian-plugin-develop | Obsidian plugin best practices, i18n, TypeScript/Chromium, release checklist |

## External Skills

Skills the harness does not vendor and installs from upstream instead — `security-audit` (Cloudflare, replaces `security-review`), `archify`, `aws-architecture-diagram`, emil (UI polish and motion), the superpowers and obsidian bridge skills (including `test-driven-development` and `verification-before-completion`), and the easy-rdbms Power. Commands and rationale: [`plugins/README.md`](../../plugins/README.md).
