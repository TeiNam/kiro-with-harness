# 스킬(Skill) 카탈로그

도메인별로 정리된 38개의 스킬을 다룬다. 각 스킬은 워크로드 태그로 분류되며 선택할 때 설치된다. CLI 는 스킬 디렉터리 전체(참고 파일 포함)를 `~/.kiro/skills/` 아래에, IDE 는 워크스페이스의 `.kiro/skills/` 아래에 설치한다. Kiro 는 설명이 맞을 때 스킬을 필요에 따라 불러오며(progressive), `/스킬명` 으로 직접 부를 수도 있다.

v7.0.0 에서 Kiro 기능이나 현재 모델이 이미 다루는 스킬 26개를 제거했다. 제거 대상은 세 부류다. 첫째, 일반 언어·프레임워크·테스트·ML·글쓰기 지식이다(python/rust patterns and testing, frontend-patterns, e2e-testing, deployment-patterns, pytorch-patterns, mle-workflow, article-writing 등). 둘째, Kiro 기능을 다시 설명하는 스킬이다(`/goal` 과 리뷰 루프를 다루는 agentic-loops, `deep-researcher` 에이전트와 내장 웹 도구 옆에 있던 deep-research). 셋째, 의존 대상이 사라졌거나 Kiro 형태가 아닌 스킬이다(lessons-learned 의 제거된 훅과 명령, CLI 티어가 설치하지 않는 Context7 MCP 를 쓰던 documentation-lookup, Claude Code 설정을 스캔하던 security-scan, 중복된 mcp-server-patterns). 설치기는 기존 설치본에서 이 스킬들을 `.harness-retired-*/` 로 옮긴다.

## 인프라(Infrastructure)

| 스킬 | 설명 |
|-------|-------------|
| docker-patterns | Dockerfile·Compose 패턴, 컨테이너 보안; `docker compose down -v`, `volume rm`, `system prune` 실행 전에 멈춘다 |
| infra-version-currency | 프로비저닝 전에 EKS, MSK, Terraform, 이미지, Helm 최신 버전을 확인하고 고정 |
| terraform-deployment | 그린필드 Terraform 버전 고정, lock 파일, fmt → validate → plan → apply 게이트 |

## 클라우드 / 데이터 엔지니어링(Cloud / Data Engineering)

| 스킬 | 설명 |
|-------|-------------|
| aws-cloud | AWS 서비스 사용, IAM 최소 권한, 서비스 선택, 비용 가드레일 |
| aws-sdk-patterns | boto3/aioboto3, AWS SDK for JS v3, AWS CLI v2 (자격 증명, 재시도, 페이지네이션, 에러) |
| aws-bedrock | Amazon Bedrock Converse/InvokeModel, 에이전트, 지식 베이스, 가드레일 |
| aws-lakehouse | S3 Tables, Apache Iceberg, Athena, EMR/Glue 위의 Spark 레이크하우스 |
| aws-etl-cdc | 변환 타입별로 DMS/Glue/Kinesis/MSK/Flink/zero-ETL 선택; CDC 패턴 |
| aws-finops | Cost Explorer, Budgets, Savings Plans vs RI, rightsizing, 단위 경제성, showback/chargeback |
| log-data-offloading | RDBMS 로그·시계열 데이터를 S3 나 OpenSearch 로 옮김(파티셔닝, ISM, 티어링) |
| duckdb-patterns | DuckDB 분석, 클러스터 없이 Parquet/Iceberg 쿼리 |
| python-data-analysis | pandas/polars/DuckDB 데이터 분석 워크플로 |

## 데이터베이스 (NoSQL & 분석)

RDBMS 설계·마이그레이션 스킬은 별도 easy-rdbms 플러그인에 들어 있다.

| 스킬 | 설명 |
|-------|-------------|
| mongodb-guideline | MongoDB 스키마 설계, 컬렉션·인덱스 생성, 샤딩 |
| mongodb-patterns | MongoDB 런타임: 집계, 쿼리·인덱스 사용, 트랜잭션, 비동기 풀 |
| dynamodb-guideline | DynamoDB 단일 테이블 설계, GSI, 용량 계획 |
| clickhouse-io | ClickHouse 분석, MergeTree 엔진, 구체화된 뷰 |
| redis-patterns | Redis 자료구조, 캐싱, 락, 레이트 리밋; `FLUSHALL`/`FLUSHDB`/대량 삭제 전에 멈춘다 |

## 백엔드(Backend)

| 스킬 | 설명 |
|-------|-------------|
| fastapi-backend-best-practices | FastAPI 프로젝트 구조, 비동기, 도메인 모델링, API 설계, 테스트, 보안, 배포 |
| prisma-patterns | Prisma ORM 스키마, 쿼리, 마이그레이션; `migrate dev` 가 데이터베이스 초기화를 물으면 멈춘다 |

## 프론트엔드(Frontend)

| 스킬 | 설명 |
|-------|-------------|
| vite-patterns | Vite 설정, 플러그인, HMR, 환경변수, 라이브러리 모드, 빌드 최적화 |
| liquid-glass-design | SwiftUI, UIKit, WidgetKit용 Apple Liquid Glass 디자인 시스템 |
| frontend-slides | 애니메이션 HTML 프레젠테이션, 또는 PowerPoint 를 웹으로 변환 |

## AI / LLM

| 스킬 | 설명 |
|-------|-------------|
| claude-api | Claude API: Messages, 스트리밍, 도구 사용, 비전, 확장 사고, 배치, 프롬프트 캐싱, Agent SDK |
| foundation-models-on-device | Apple FoundationModels 프레임워크: 온디바이스 생성, `@Generable`, 도구 호출 |
| mcp-builder | MCP 서버 스캐폴딩·강화: 트랜스포트, 도구/리소스/프롬프트, 입력 검증, Kiro 등록 |
| fable-mode | Fable 5.2 세션 운영: 승인된 프로필에서만 세션으로 사용(핀 금지), 단독 / 오케스트레이션 / 최종 판정 1콜 |

## 아키텍처 및 운영(Architecture & Operations)

| 스킬 | 설명 |
|-------|-------------|
| drawio-diagram | 격자 위의 draw.io 다이어그램, MCP 생성 → 내보내기 → 검증 → 편집 루프 |
| production-audit | 출시 전 또는 머지 후 로컬 근거 기반 프로덕션 준비 감사 |
| gitignore-generator | `.gitignore` 생성·갱신; 기본으로 에이전트 설정 디렉터리(`.kiro/`, `.claude/`, `.codex/`)와 시크릿을 제외 |

## 글쓰기(Writing)

| 스킬 | 설명 |
|-------|-------------|
| readme-rule | README 상단 구성: 제목, 프로젝트가 실제로 쓰는 기술의 배지, 한 문장 설명, 데모, Quick Start; 후원 배지는 git remote owner 가 `teinam` 일 때만 |
| tech-writer | 한국어 기술 문서 작성·윤문: 번역투, 과장, 모호함 제거; 전제조건, 예제, 일관된 용어 보강 |
| humanize-korean | AI가 쓴 한글 텍스트 윤문: 10대 카테고리 86개 AI 티 패턴 탐지·제거, 내용 불변 (im-not-ai v2.5.4 이식) |
| humanize-writing | 웹·장문 글쓰기의 AI 티 제거와 실제 품질 향상 (영어/범용, humanize-korean 의 짝) |

## 문서 및 산출물(Documents & Deliverables)

| 스킬 | 설명 |
|-------|-------------|
| pdf-generation | PDF 생성·채우기·추출: reportlab(데이터), WeasyPrint(HTML/CSS), pandoc+Typst(마크다운), pypdf/pdfplumber(읽기/폼) |
| pptx-generation | python-pptx(또는 pptxgenjs)로 네이티브 .pptx 생성; 오버플로와 시각 QA 주의사항 반영 |
| docx-generation | python-docx / pandoc으로 네이티브 .docx 생성 |
| xlsx-generation | openpyxl / XlsxWriter / pandas로 .xlsx 생성; 실시간 수식, 재계산, 오류 0 전달 |

## 특수 분야(Specialty)

| 스킬 | 설명 |
|-------|-------------|
| obsidian-plugin-develop | Obsidian 플러그인 모범 사례, i18n, TypeScript/Chromium, 릴리스 체크리스트 |

## 외부 설치 스킬(External)

하네스가 벤더링하지 않고 상위 설치 경로로 받는 스킬이다. `security-audit`(Cloudflare, `security-review` 대체), `archify`, `aws-architecture-diagram`, emil(UI 폴리시·모션), superpowers·obsidian 브리지 스킬(`test-driven-development`·`verification-before-completion` 포함), easy-rdbms Power가 여기에 속한다. 명령과 판정은 [`plugins/README.md`](../../plugins/README.md)에 있다.
