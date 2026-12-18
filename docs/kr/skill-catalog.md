# 스킬(Skill) 카탈로그

도메인별로 정리된 64개의 스킬(아래는 주요 항목; 전체는 워크로드 태그로 선택 설치). CLI 는 `~/.kiro/skills/`, IDE 는 워크스페이스 `.kiro/skills/` 에 스킬 디렉터리째(참고 파일 포함) 설치되며, Kiro 가 설명을 보고 필요할 때 불러온다(progressive). `/스킬명` 으로 직접 부를 수도 있다.

## 인프라(Infrastructure)

| 스킬 | 설명 |
|-------|-------------|
| docker-patterns | 컨테이너 패턴, 멀티 스테이지 빌드, Compose 모범 사례 |
| deployment-patterns | 배포 전략, 블루-그린, 카나리, 롤백 |
| video-editing | 비디오 처리 및 편집 자동화 |

## 클라우드 / 데이터 엔지니어링(Cloud / Data Engineering)

| 스킬 | 설명 |
|-------|-------------|
| aws-cloud | AWS 서비스 사용, IAM 최소 권한, 서비스 선택, 비용 가드레일 |
| aws-sdk-patterns | boto3/aioboto3, AWS SDK for JS v3, AWS CLI v2 (자격증명·재시도·페이지네이션·에러) |
| aws-bedrock | Amazon Bedrock Converse/InvokeModel, 에이전트, 지식 베이스, 가드레일 |
| aws-lakehouse | S3 Tables, Apache Iceberg, Athena, EMR/Glue Spark 레이크하우스 |
| aws-etl-cdc | 전처리 타입별로 DMS/Glue/Kinesis/MSK/Flink/Zero-ETL 선택; CDC 패턴 |
| aws-finops | Cost Explorer·Budgets·Savings Plans vs RI·rightsizing·단위경제학·showback/chargeback (FinOps) |
| log-data-offloading | RDBMS 로그/시계열 데이터를 S3·OpenSearch로 오프로드(파티셔닝·ISM·티어링) |
| infra-version-currency | 프로비저닝 전 EKS/MSK/Terraform/이미지 최신 버전 확인·고정 |
| terraform-deployment | 그린필드 Terraform 버전 고정·lock, fmt→validate→plan→apply 게이트 |
| duckdb-patterns | DuckDB 분석, 클러스터 없이 Parquet/Iceberg 쿼리 |
| python-data-analysis | pandas/polars/DuckDB 데이터 분석 워크플로 |
| analysis-methodology | 분석 판단층: 프레이밍·기법 선택·인과/실험 설계·도메인 플레이북 |

## 데이터베이스 (NoSQL & 분석)

v2에서 RDBMS 설계/마이그레이션 스킬(mysql-guideline, postgres-guideline, rdbms-naming, database-migrations)은 별도 easy-rdbms 플러그인으로 이관됨.

| 스킬 | 설명 |
|-------|-------------|
| mongodb-guideline | MongoDB 스키마 설계, 집계, 샤딩 |
| mongodb-patterns | MongoDB 런타임 — 집계, 쿼리/인덱스 사용, 트랜잭션, 비동기 풀 |
| dynamodb-guideline | DynamoDB 단일 테이블 설계, GSI, 용량 계획 |
| clickhouse-io | ClickHouse 분석, MergeTree 엔진, 구체화된 뷰 |

## 백엔드 프레임워크(Backend Frameworks)

| 스킬 | 설명 |
|-------|-------------|
| fastapi-backend-best-practices | FastAPI 프로젝트 구조, 비동기, 도메인 모델링, API 설계, 테스트, 보안, 배포 |

## 프론트엔드(Frontend)

| 스킬 | 설명 |
|-------|-------------|
| vite-patterns | Vite 6/7 설정, 플러그인, HMR, 환경변수, 라이브러리 모드, 빌드 최적화 |
| frontend-patterns | 일반 프론트엔드 아키텍처, 상태 관리 |
| liquid-glass-design | Apple Liquid Glass 디자인 시스템 패턴 |
| frontend-slides | 프레젠테이션/슬라이드 프레임워크 패턴 |

## AI / LLM

| 스킬 | 설명 |
|-------|-------------|
| claude-api | Claude API 통합, 스트리밍, 도구 사용 |
| cost-aware-llm-pipeline | LLM 비용 최적화, 캐싱, 모델 라우팅 |
| foundation-models-on-device | 온디바이스 모델 배포, 양자화, ONNX |
| pytorch-patterns | PyTorch 학습 루프, 데이터 로딩, 분산 처리 |
| ai-regression-testing | AI 출력 회귀 테스트, 골든 데이터셋 |
| mle-workflow | 프로덕션 ML 엔지니어링 — 데이터 계약, 학습, 평가, 배포, 모니터링 |

## 아키텍처(Architecture)

| 스킬 | 설명 |
|-------|-------------|
| architecture-decision-records | ADR 템플릿, 의사결정 기록 |
| mcp-server-patterns | MCP 서버 구현 패턴 |
| mcp-builder | MCP 서버 스캐폴딩·강화 — 트랜스포트, 도구/리소스/프롬프트, 입력 검증, Kiro 등록 |
| codebase-onboarding | 코드베이스 탐색, 의존성 매핑 |

## 품질 및 엔지니어링(Quality & Engineering)

| 스킬 | 설명 |
|-------|-------------|
| agentic-loops | Kiro `/goal`·리뷰 루프·DAG 위임을 위한 루프 엔지니어링; 증거 기반 완료 |
| fable-mode | Fable 5.2 세션 운영 — 승인된 프로필에서 세션으로만 쓰기(핀 금지), 단독·오케스트레이션·최종 판정 1콜, 공식 Fable 5.2 지침 |
| documentation-lookup | 문서 검색 및 조회 패턴 |

## 워크플로 스킬(Workflow Skills)

| 스킬 | 설명 |
|-------|-------------|
| security-scan | 자동화된 보안 스캐닝 패턴 |
| e2e-testing | 엔드투엔드 테스트 전략 및 프레임워크 |

## 글쓰기 및 리서치(Writing & Research)

| 스킬 | 설명 |
|-------|-------------|
| article-writing | 기술 문서 구조, 초안 작성, 편집 |
| readme-rule | README 배지 배너 — 프로젝트가 실제로 쓰는 기술만 배지로; 후원 배지는 git remote owner 가 `teinam` 일 때만 |
| humanize-korean | AI가 쓴 한글 텍스트 윤문 — 10대 카테고리 86개 AI 티 패턴 탐지·제거, 내용 불변. 정량 shim·서법·어휘 복원·변경률 게이트 스크립트 포함 (im-not-ai v2.5.4 이식) |
| humanize-writing | 웹/장문 글쓰기의 AI 티(tell) 제거 + 실제 품질 향상 (영어/범용, humanize-korean의 짝) |
| content-engine | 콘텐츠 파이프라인, 스케줄링, 멀티 플랫폼 |
| deep-research | 심층 리서치 방법론, 출처 평가 |
| crosspost | 크로스 플랫폼 콘텐츠 배포 |

## 문서 및 산출물(Documents & Deliverables)

| 스킬 | 설명 |
|-------|-------------|
| pdf-generation | PDF 생성/채우기/추출 — reportlab(데이터), WeasyPrint(HTML/CSS), pandoc+Typst(마크다운), pypdf/pdfplumber(읽기/폼) |
| pptx-generation | python-pptx(또는 pptxgenjs)로 네이티브 .pptx; 오버플로·시각 QA 주의사항 반영 |
| docx-generation | python-docx / pandoc로 네이티브 .docx; DXA 표 폭, US Letter, 스타일 |
| xlsx-generation | openpyxl / XlsxWriter / pandas로 .xlsx; 실시간 수식, LibreOffice 재계산, 오류 0 전달 |
| brand-guidelines | 브랜드 색·폰트·로고·보이스를 문서·덱·웹 산출물에 일관 적용 |

## 언어별 테스트(Language-Specific Testing)

| 스킬 | 설명 |
|-------|-------------|
| python-testing | pytest, 픽스처, parametrize, 커버리지 |
| rust-testing | Rust 테스트, 속성 기반 테스트, 통합 테스트 |

## 언어별 패턴(Language-Specific Patterns)

| 스킬 | 설명 |
|-------|-------------|
| python-patterns | Python 관용구, 데코레이터, 컨텍스트 매니저 |
| rust-patterns | Rust 소유권, 라이프타임, 트레이트 패턴 |

## 특수 분야(Specialty)

| 스킬 | 설명 |
|-------|-------------|
| obsidian-plugin-develop | Obsidian 플러그인 모범 사례, i18n, TypeScript/Chromium, 릴리스 체크리스트 |

## 외부 설치 스킬(External)

하네스가 벤더링하지 않고 상위 설치 경로로 받는 스킬이다 — `security-audit`(Cloudflare, `security-review` 대체), `archify`, `aws-architecture-diagram`, emil(UI 폴리시·모션), superpowers·obsidian 브리지 스킬(`test-driven-development`·`verification-before-completion` 포함), easy-rdbms Power. 명령과 판정은 [`plugins/README.md`](../../plugins/README.md).
