# Kiro Harness

[English](README.md)

![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-yellow.svg)
![Node.js](https://img.shields.io/badge/Node.js-22.12+-339933.svg)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/teinam)

Kiro IDE를 위한 하네스 엔지니어링. 계층(CLI / IDE) 기반 설치 관리자로 워크로드와 모델 프로바이더를 선택하여, 큐레이션된 스티어링 규칙, 훅, 에이전트, 스킬, MCP 설정을 Kiro 워크스페이스에 배포합니다. CLI 계층은 **Kiro CLI V3 엔진**을 대상으로 합니다(tag 기반 `tools`와 능력 기반 `permissions`를 갖춘 V3-native 에이전트, standalone 훅 파일). 설치 관리자는 동일 역할 티어를 세 가지 모델 사용 패턴 — Claude(기본: Opus 5.5 / Sonnet 5.5 / Haiku 5.5), GPT-5.6, 또는 **mixed**(Claude가 작성, GPT-5.6이 리뷰·감사 역할 담당)으로 최적화하며, 자산 fleet을 중복하지 않습니다: 프로바이더 특화 모델 ID, 노력(effort) 가이드, 운영 노트, 교차 패밀리 리뷰 우선순위를 설치 산출물에 기록합니다. 핀하는 천장(Opus 5.5)에서 더 필요하면 **effort**를 올리고, 승인된 Enterprise 프로필이면 **Fable 5.2 세션**으로, 그다음은 다른 모델 패밀리로 옆(sideways) 에스컬레이션합니다 — 역할 기반 모델 라우팅, DAG 스타일 병렬 위임, 강제 git 파이프라인, 공유 에이전트 협업 가이드(AGENTS.md).

## 빠른 시작

설치 관리자는 **계층 × 카테고리 트리** 모델을 사용합니다: `cli` 또는 `ide`를 선택한 후 카테고리를 선택하세요.

```bash
# 대화형 설치 (가이드 프롬프트: 티어, scope, 카테고리, 리뷰 백엔드, MCP 프록시)
node install.js              # 또는: node install.js -i

# CLI 계층: 글로벌 기본 설정 설치 (오케스트레이터 에이전트, 스킬 → ~/.kiro)
node install.js cli --scope global

# OpenAI GPT-5.6 Sol / Terra / Luna로 최적화한 동일 fleet
node install.js cli --scope global --provider=openai

# Mixed: Claude가 작성, GPT-5.6이 네이티브 리뷰어 실행(--review-backend=kiro로 설치)
node install.js cli --scope global --provider=mixed --review-backend=kiro

# Claude는 기본값; 프로바이더 선택은 IDE/워크스페이스 설치에도 적용됨
node install.js ide --provider=anthropic --dev=frontend
node install.js cli --scope workspace --dev=rust,python

# 프론트엔드 개발 (React/TypeScript)
node install.js ide --dev=frontend

# Python 백엔드 (FastAPI)
node install.js cli --scope workspace --dev=python

# 클라우드 인프라 작업 (AWS DevOps/IaC/FinOps)
node install.js cli --scope global --category=cloud

# LLM + 에이전트 구축
node install.js ide --ai=llm,agent

# 데이터 엔지니어링: 분석 + AWS 레이크하우스
node install.js cli --scope workspace --data=aws-analytics,dynamodb

# 카테고리 트리 보기
node install.js --list

# 저수준: 워크로드 키로 직접 설치 (레거시 표면, 카테고리와 합집합)
node install.js cli --scope global --workload rust,mongodb

# 설치 상태 확인
node install.js --status
node install.js --status --scope global

# 파일을 쓰지 않고 미리보기 (모든 명령어에서 작동)
node install.js cli --scope workspace --dev=rust --dry-run
```

> **기본값:** CLI는 기본적으로 글로벌에 설치됩니다(~/.kiro); IDE는 기본적으로 워크스페이스에 설치됩니다(프로젝트 .kiro).
> **카테고리 선택:** `--category=dev,cloud`는 전체 카테고리를 선택하고, `--dev=rust,python`은 중분류를 선택하며(대분류 자동), `--writing-social=voice`는 소분류를 선택합니다(소분류가 있는 중분류만). 미선택 레벨은 모든 하위 옵션을 기본값으로 사용합니다.

## 설치 계층

### CLI 계층 (`kiro-cli chat`)

V3-native JSON 에이전트(tag 기반 `tools` + 능력 기반 `permissions`), 2개 gate 훅을 standalone `hooks/*.json` 파일로, 그리고 `skill://` 리소스로서의 스킬을 설치합니다. Kiro CLI V3 엔진이 필요합니다(`kiro-cli settings chat.agentEngine v3`, 또는 한 세션용 `kiro-cli --v3`).

**글로벌** (`~/.kiro/agents`, `~/.kiro/skills/`):
- 오케스트레이션 에이전트: kiro-cli, architect, deep-researcher, devops, peer-reviewer
- 리뷰 에이전트: code-reviewer, security-reviewer, translator-docs
- 스티어링: minimal-core (압축 코어 규칙) + ponytail. 협업 규약은 오케스트레이터 프롬프트에 들어 있어 따로 설치하지 않습니다
- 스킬: 오케스트레이터의 점진적 `skill://` 로드

**워크스페이스** (`.kiro/agents/`):
- build-error-resolver (모든 언어), e2e-runner, database-reviewer (NoSQL — MongoDB/DynamoDB)
- `tech-writer` 스킬용 기술 문서 작성 파이프라인 (tech-doc-writer, doc-quality-detector, doc-clarity-reviewer, tech-fidelity-auditor, tech-writer-monolith)

### IDE 계층 (Kiro IDE)

Markdown 에이전트와 별도 훅 파일, 그리고 스킬 디렉터리를 설치합니다(IDE 도 Agent Skills 를 네이티브로 읽습니다).

**워크스페이스** (`.kiro/agents/`, `.kiro/hooks/`, `.kiro/steering/`, `.kiro/skills/`):
- 에이전트: CLI와 동일한 역할, Markdown 형식
- 훅: pre-write-guard, git-pipeline-guard — CLI 계층과 같은 게이트 스크립트를 실행하는 command 액션 (exit 2 는 차단)
- 스티어링: 언어 규칙 (fileMatch), 핵심 규칙 (always)
- 스킬: 참고 파일까지 디렉터리째 — 설명이 맞을 때 불러오고 `/스킬명` 으로 직접 부른다
- MCP: `.kiro/settings/mcp.json`

## 설치 카테고리 (3단 카테고리 트리)

설치 관리자는 이제 **카테고리 트리**(대분류 → 중분류 → 소분류)를 통해 설치를 구성하며, 레거시 저수준 워크로드 표면은 호환성을 위해 유지합니다.

**대분류:** dev, cloud, ai, data, research, writing.

| 대분류 | 중분류 | 소분류 | 매핑 워크로드 | 목적 |
|--------|--------|--------|------|----------|
| **dev** | frontend | — | frontend, typescript | React / Next / Vite / TypeScript |
| | python | — | python | FastAPI |
| | rust | — | rust | Rust 백엔드 |
| | nodejs | — | node, javascript | Node.js / Prisma |
| | go | — | go | Go 백엔드 |
| | java | — | java | Java |
| | kotlin | — | kotlin | Kotlin |
| | cpp | — | cpp | C/C++ 시스템 |
| | csharp | — | csharp | C# 백엔드 |
| | php | — | php | PHP |
| | perl | — | perl | Perl 스크립트 |
| | apple | — | swift | iOS/macOS (Swift/SwiftUI) |
| | mobile | — | mobile | Android / Flutter |
| | architecture | — | architecture | ADR / 다이어그램 / 온보딩 |
| | obsidian | — | obsidian, frontend | Obsidian 플러그인 |
| | chrome | — | frontend | Chrome 확장 (예약 — frontend 스위트) |
| | claude | — | ai-agent | Claude Code 플러그인 (예약 — ai-agent 스위트) |
| **cloud** | infra | — | cloud | IaC · EKS · ECS · Lambda · 관측성 |
| | finops | — | finops | 청구 · 가격 설정 |
| | integration | — | cloud | SNS · SQS · MQ · Step Functions |
| **ai** | llm | — | ai | LLM 사용 (Bedrock · Claude API · pytorch) |
| | agent | — | ai-agent | 에이전트/하네스 구축 (loop · mcp) |
| **data** | duckdb | — | python-data | DuckDB 분석 |
| | python-data | — | python-data, ai | Python 분석 (pandas / pytorch / MLE) |
| | aws-analytics | — | cloud, python-data | AWS 분석 (Glue · Athena · S3 Tables · Iceberg) |
| | mongodb | — | mongodb | MongoDB 설계 |
| | dynamodb | — | dynamodb | DynamoDB 설계 |
| **research** | websearch | — | research | 웹 검색 · 자료조사 (exa · brave MCP) |
| | report | — | report | 기술 리포트 작성 · 검증 |
| **writing** | general | — | writing | 일반 글쓰기 (블로깅 · PPT · 창작 · 번역) |
| | social | voice / content / visual | writing | 소셜 콘텐츠 (LinkedIn 등) |

**사용법:** `--category=dev,cloud`는 대분류 전체를 선택하고, `--dev=rust,python`은 중분류를 선택하며(대분류 자동 활성화), `--writing-social=voice`는 소분류를 선택합니다(소분류가 있는 중분류만). 미선택 레벨은 **모든** 하위 옵션을 기본값으로 사용합니다. 필요에 따라 `--review-backend` 및 `--mcp-proxy`(IDE)와 함께 사용합니다.

**클라우드 워크로드 상세:** `cloud` 카테고리는 AWS DevOps(IaC·컨테이너화·관측성)와 통합(메시징)을 다룹니다. FinOps(청구/가격 MCP·비용 추적)는 별도 `finops` 워크로드로 분리되어 `--cloud=finops`로 선택합니다(`--category=cloud`에는 자동 포함). cloud 스위트에는 **데이터 엔지니어링**: S3 Tables / Iceberg / Athena 레이크하우스, DMS/Glue/Kinesis/MSK/Flink ETL & CDC, RDBMS→S3/OpenSearch 로그 오프로딩, EKS/MSK 버전 최신성 확인, Terraform 배포가 포함됩니다([aws-cloud](skills/aws-cloud/SKILL.md), [aws-lakehouse](skills/aws-lakehouse/SKILL.md), [aws-etl-cdc](skills/aws-etl-cdc/SKILL.md), [log-data-offloading](skills/log-data-offloading/SKILL.md), [terraform-deployment](skills/terraform-deployment/SKILL.md) 참고).

**레거시 워크로드 표면:** `--workload=<키,...>|all`은 저수준 직접 워크로드 키 지정을 계속 지원합니다. 카테고리 선택과 합집합됩니다. 숨은/고립 워크로드 키는 없습니다 — 모든 워크로드가 카테고리 트리에서 도달 가능하며, `scripts/lib/categories.js`의 커버리지 테스트가 이를 강제합니다.

## 리뷰 백엔드 토글

`--review-backend`로 코드 리뷰 에이전트 설치 방식을 제어하세요:

- `--review-backend claude` (기본값): 네이티브 리뷰어 제외; `peer-reviewer` 에이전트를 통해 리뷰 라우팅 (터미널 Claude Code `claude -p` 호출로 교차 모델 의견 수렴 — Kiro + Claude 2-way)
- `--review-backend cross`: `claude`와 동일하게 라우팅하되, `peer-reviewer`가 Claude Code(`claude -p`)와 Codex CLI(`codex`) **양쪽** 의견을 모아 **Kiro + Claude + Codex 3-way**로 종합합니다. 온디맨드 `cross-review.sh`도 설치합니다(`bash .kiro/hooks/cross-review.sh`로 커밋되지 않은 변경을 교차 점검). 각 외부 CLI는 없으면 graceful하게 건너뜁니다. 모든 리뷰가 3-way일 필요는 없으므로, 이 스크립트는 자동 훅이 **아니라** 선택 실행입니다.
- `--review-backend kiro`: 네이티브 Kiro 리뷰어 에이전트 설치 (code-reviewer, security-reviewer, database-reviewer)

빌드 에이전트(build-error-resolver, 언어 build-resolver, e2e-runner, kiro-cli)는 이 토글과 관계없이 항상 네이티브입니다.

## 모델

에이전트 모델 할당은 역할 기반이며, **프로바이더 독립적인 세 능력 티어**로 구성됩니다. 각 에이전트 정의의 `model` 필드가 유일한 소스이며, [`scripts/lib/model-policy.js`](scripts/lib/model-policy.js)에서 기록됩니다. 이 하네스는 **Kiro 세 모델에 최적화**되어 있습니다 — **`claude-opus-5.5`**(심층 추론, 천장), **`claude-sonnet-5.5`**(균형, 기본 코딩 티어), **`claude-haiku-5.5`**(비용 최적화). `kiro-cli` 오케스트레이터(설치 시 기본 에이전트로 지정)는 천장 티어에서 추론 에이전트와 함께 실행되며, 물량이 많은 코딩 에이전트는 `claude-sonnet-5.5`, 비용 민감 역할은 `claude-haiku-5.5`를 씁니다.

| 티어 | 모델 | 에이전트 |
|------|------|----------|
| 심층 추론 (천장) | `claude-opus-5.5` | kiro-cli(오케스트레이터), architect, security-reviewer, deep-researcher, devops, peer-reviewer, tech-fidelity-auditor, doc-clarity-reviewer |
| 균형 (기본) | `claude-sonnet-5.5` | code-reviewer, refactor-cleaner, build-error-resolver, database-reviewer, e2e-runner, doc-quality-detector, tech-doc-writer, tech-writer-monolith |
| 비용 최적화 | `claude-haiku-5.5` | translator-docs |

설계 원칙: **Opus 5.5가 오케스트레이션과 추론을 담당하고, Sonnet 5.5가 코딩 물량을 처리하며, Haiku 5.5는 값싼 대량 작업을 맡는다.** 기술 작성 파이프라인에서는 stage별로 분담합니다: 탐지와 드래프팅은 Sonnet으로 유지되고, fidelity와 clarity 판정(개방형 판단)은 Opus에서 실행됩니다. 동일한 능력 티어가 OpenAI에도 매핑됩니다: `deep-reasoning → gpt-5.6-sol`, `balanced → gpt-5.6-terra`, `cost-optimized → gpt-5.6-luna`. `--provider=anthropic|openai|mixed`로 선택하세요. 설치기는 설치된 산출물만 변경하며 Anthropic 우선 소스 자산은 손대지 않습니다. 또한 모든 설치된 에이전트에 그 에이전트의 모델 패밀리에 맞는 간결한 운영 노트를 주입합니다(글로벌 플래그가 아니라): Claude 패밀리 에이전트는 plan/자가검증과 1M 컨텍스트 가이드를 받고, GPT 패밀리 에이전트는 배치 도구 가이드 및 272K 토큰 가격 경계(1M 윈도우, 272K 이상 2배 요금)를 받으며, Haiku 5.5 에이전트는 100K 토큰 가격 경계도 받습니다(이하 0.06배, 이상 0.3배). 전체 배정·훅→티어 가이드·프로바이더 전환: [모델 라우팅](docs/kr/model-routing.md).

**`mixed` 패턴(Claude 작성, GPT-5.6 리뷰).** `--provider=mixed`는 산출물을 만들거나 변경하는 역할을 모두 Claude 티어에 그대로 두고, 리뷰·감사 역할만 같은 티어의 GPT-5.6 모델로 옮깁니다: `security-reviewer`, `tech-fidelity-auditor`, `doc-clarity-reviewer`는 `gpt-5.6-sol`에서, `code-reviewer`, `database-reviewer`는 `gpt-5.6-terra`에서 실행합니다. 작성자와 같은 패밀리의 리뷰어는 작성자와 같은 맹점을 공유하며, 이 리뷰어들은 외부 CLI에는 없는 하네스의 스티어링, 스킬, MCP 서버를 그대로 받습니다. `peer-reviewer`는 외부 의견을 모으는 역할이라 Opus에 남고(GPT 쪽은 Codex가 담당), `cross-review.sh`는 Anthropic 프로필과 같이 Codex를 먼저 실행합니다. 네이티브 `*-reviewer` 에이전트는 `--review-backend kiro`에서만 설치됩니다. Fable·GPT-6.x 는 어떤 패턴에서도 핀하지 않습니다(아래 "모델 가용성").

### 더 필요할 때 — 안 → 위 → 옆

에이전트에 핀하는 천장은 `claude-opus-5.5` 입니다. 태스크가 그 이상을 요구하면 세 방향으로 갑니다. 셋 다 **세션 단위**이고 에이전트 핀을 바꾸지 않습니다:

1. **안 — effort 를 올린다.** 기본은 Opus 5.5·Sonnet 5.5 `high`, Haiku 5.5 `medium` 입니다. 2026-12-18 Kiro CLI 3.12 실측(`scripts/eval-models.js`)에서 `max` 는 `high` 와 같은 결과에 크레딧 5~17배·시간 7~22배를 썼습니다 — 예: 코드 리뷰 Sonnet 5.5 `high` 0.67 크레딧/19초 vs `max` 8.65/370초(결함 5/5 동일). 그래서 `max` 는 기본값이 아니라 필요한 세션에서 `/effort xhigh` → `max` 로 올리는 단계입니다. Kiro 는 effort 를 **모델별**(`chat.modelDefaults`)로만 적용하고 그 설정은 객체 전체를 대체하므로, 설치기는 프로바이더가 쓰는 모든 모델을 담은 명령 하나를 출력합니다. 어떤 티어도 `low` 를 쓰지 않습니다 — 5.5 지침상 긴 에이전트 프롬프트에서 검색·검사를 건너뜁니다.
2. **위 — Fable 5.2 세션.** 관리자가 model governance 로 승인한 Kiro Enterprise 프로필에서만(US, 6x) 새 세션(`kiro-cli chat --model claude-fable-5.2`)으로 엽니다. 난제 단독 해결·오케스트레이션 마스터·최종 판정 1콜과 운영 규칙은 [`fable-mode`](skills/fable-mode/SKILL.md) 스킬. 하네스 에이전트는 모두 티어가 핀돼 있어, Fable 세션에서 위임해도 실행은 그 티어 요율로 돕니다(실측).
3. **옆 — 다른 모델 패밀리.** 같은 패밀리에 다시 프롬프트하면 상관된 blind spot 을 깨뜨릴 수 없습니다. Kiro 안의 GPT 세션(`gpt-5.6-sol`, Enterprise 의 `gpt-6.2-astra`)은 스티어링·스킬·MCP 를 그대로 가진 다른 패밀리 시각이고, `peer-reviewer`(터미널 `claude -p` + `codex`)와 `--review-backend cross` 의 `bash .kiro/hooks/cross-review.sh` 는 하네스 밖의 독립 의견입니다. 선택된 프로바이더가 우선순위를 정합니다(Anthropic·mixed → Codex 먼저, OpenAI → Claude Code 먼저). **독립성** 또는 **grinding** 이 가치인 곳으로 넘기세요 — 이 fleet 이 작성한 코드의 adversarial review, 두 의견이 어긋날 때 tie-break, 대규모 기계 편집, 막힌 상태의 두 번째 진단.

> **옆 축을 가치있게 만드는 규칙:** 중요한 무언가의 *유일한* 독자가 외부 패밀리가 되게 하지 마세요. 그것만 보고하는 발견은 실제 코드로 확인해야 하고, 두 패밀리가 독립적으로 플래그하는 발견이 높은 신뢰도입니다. `cross-review.sh` 는 실행 끝에 이를 출력하며, 리뷰 전에 **blast radius**(변경되지 *않았지만* 리뷰해야 할 파일 — reverse `require`/`import` 참조와 과거 co-change)를 추출합니다. Kiro 의 `/review`(Preview)는 기본 에이전트에서 Sonnet 5.5 로만 돌아, Claude 가 쓴 코드에는 same-family 점검입니다.

> **모델 가용성:** CLI V3 는 쓸 수 없는 모델로 핀된 에이전트의 요청을 **폴백 없이 실패**시킵니다(실측: `runError` "Agent … is configured to use model …, which is not available"). 같은 사용자라도 프로필마다 목록이 다르므로, 하네스는 모든 플랜에서 쓸 수 있는 모델만 핀합니다 — Opus·Sonnet·Haiku 5.5(GA), GPT-5.6 Sol/Terra/Luna. Fable 5.2(Enterprise + governance, US, 6x), GPT-6.2 Astra·GPT-6 Luna(Enterprise 제한 공개), Amazon Ergo(Experimental, effort 설정 없음), Grok 4.7(2.7x, 미측정)는 **세션 전용**입니다(`SESSION_ONLY_MODELS`). 핀이 없는 에이전트(`kiro_default`, Crew, 내장 서브에이전트)는 `chat.defaultModel` 을 쓰므로 CLI 글로벌 설치가 이를 오케스트레이터 모델(`claude-opus-5.5`)로 맞춥니다 — 설정이 없으면 서비스 기본값인 이전 세대(Opus 4.8)가 잡힙니다.

## Kiro 버전 호환성 (CLI V3 / IDE 1.0)

- **CLI V3 전용.** CLI 계층은 V3 네이티브 에이전트를 설치합니다: 태그 기반 `tools`(`read`/`write`/`shell`/`web`), 능력 `permissions`(`kiro-cli agent upgrade`로 기존 tool별 정규식 규칙에서 변환 후 검토), CLI 2.x 필드 없음(`allowedTools`, `toolsSettings`, `toolAliases`). V3은 2.x 전용 프로필을 건너뛰므로 기존 포맷은 조용히 다른 에이전트로 폴백하게 됩니다. 2개 게이트 훅은 standalone `~/.kiro/hooks/*.json`으로 설치됩니다(v1 schema, `PreToolUse`, matcher `write`/`shell`). V3은 모든 에이전트 및 서브에이전트 세션마다 이를 실행합니다. `--cli-version 2`는 거부되며, 마지막 2.x 포맷 하네스는 커밋 `6d85d08`(v3.4.0)입니다. V3 활성화: `kiro-cli settings chat.agentEngine v3`(또는 한 세션만: `kiro-cli --v3`).
- **V3에 없는 도구**는 모든 에이전트에서 제거했습니다: `use_aws`(devops는 이제 `aws` CLI를 쓰며, 읽기 전용 서브커맨드는 사전 승인되고 뮤테이션은 확인을 묻습니다), `thinking`, `todo_list`, `report_issue`.
- **서브에이전트 권한(V3):** 서브에이전트의 도구 호출은 부모 세션도 허용할 때만 확인 없이 실행됩니다. 그래서 오케스트레이터는 위임에 필요한 읽기 전용 규칙(웹 리서치, devops의 읽기 전용 MCP 서버, `codex review --uncommitted`/`--base`, 고정 경로에 설치된 `cross-review.sh`)을 갖고, 쓰기 도구가 없는 서브에이전트(그리고 `peer-reviewer`·`translator-docs`)만 자동 시작하며, 쓰기와 인프라 뮤테이션은 확인을 묻습니다. `claude`·`codex exec` 직접 호출도 묻습니다. 아무 프롬프트와 플래그나 받기 때문입니다.
- **셸 규칙(V3):** 셸 glob은 명령 전체에 매칭되므로 `aws * get-*`는 인자에 `get-`을 넣은 뮤테이션도 통과시킵니다. 그래서 `aws` 조회를 사전 승인한 에이전트는 AWS 뮤테이션 동사, `aws s3 cp/mv/rm/sync`, `secretsmanager get-secret-value` 같은 시크릿 조회에 `ask` 규칙을 둡니다(ask가 allow보다 우선). 오케스트레이터는 `write` 게이트 훅을 거치지 않고 파일을 쓰는 `sed -i`와 `tee`도 묻습니다. force push, `reset --hard`, `clean -f`, `branch -D`는 `git -C` 형태와 플래그를 뒤에 붙인 형태까지 거부하고, 외부 CLI의 권한 우회 플래그(`--dangerously-*`, `codex -c`)도 거부합니다. 쓰기 도구가 있는 워크스페이스 에이전트는 워크스페이스 안(`./**`)에만 쓸 수 있습니다.
- **IDE 훅은 v1 JSON 포맷**(`.kiro/hooks/*.json`)을 사용합니다. IDE 1.0에서 도입되어 레거시 `.kiro.hook` 포맷을 대체하며, 레거시 훅은 마이그레이션 전까지 실행되지 않습니다. 설치기는 v1 JSON을 직접 생성합니다. `docs/kr/hook-reference.md` 참고.
- **V3 서브에이전트(3.12 실측):** 커스텀 오케스트레이터(`kiro-cli`)에는 커스텀 에이전트만 위임 대상으로 노출되고, 내장 서브에이전트(`general-task-execution`·`introspect`·`validation`)는 내장 `kiro_default` 에만 보입니다. 서브에이전트는 자기에게 핀된 모델로 돕니다(세션 모델과 무관). 그래서 오케스트레이터는 코드베이스 탐색을 1M 컨텍스트의 세션에서 직접 하고, 범위가 정해진 리서치·설계 질문만 위임합니다.
- **headless 와 신뢰(3.11+):** CI 나 검토하지 않은 저장소에서는 `kiro-cli chat --no-interactive --workspace-trust=untrusted` 로 폴더의 MCP·에이전트·훅·steering 을 불러오지 않습니다(사용자 훅도 실행되지 않음). 3.12 부터 matcher 없는 `SessionStart`/`SessionEnd` 훅은 메인 세션에서만 돕니다 — 하네스 게이트 훅은 `PreToolUse` 라 영향이 없습니다.
- **기본 리소스 상속(CLI 2.7+):** 커스텀 에이전트는 자신의 `resources`에 더해 글로벌 steering·skills·`AGENTS.md`를 자동 상속합니다(3.12 실측: `resources` 가 없는 `translator-docs` 도 스킬 카탈로그를 본다). 설치를 워크로드 범위로만 엄격히 유지하려면(글로벌 끌어오기 차단) 비활성화하세요: `kiro-cli settings chat.disableInheritingDefaultResources true` (`--workspace`로 프로젝트 범위 지정 가능). 내장 에이전트는 설정과 무관하게 항상 상속합니다.
- **Hot-reload(CLI 2.10+):** `~/.kiro/agents/*` 와 `mcp.json` 편집은 세션 재시작 없이 다음 idle 경계에서 반영됩니다 — 하네스를 재설치해도 채팅 컨텍스트 손실 없이 적용됩니다.
- **세션(IDE 1.0):** IDE 1.0은 새 세션 저장 포맷을 씁니다. 0.x 세션은 마이그레이션이 필요합니다(각 세션의 **Migrate** 버튼, 또는 세션을 열면 자동 마이그레이션). 이는 하네스와 무관합니다 — 하네스는 세션이 아니라 자산을 설치하며, hot-reload 덕분에 설치기를 다시 실행해도 활성 세션이 유지됩니다.
- **에이전트 포커스 모드(IDE 1.0, 실험적):** 다중 병렬 세션과 workflow picker(Spec/Plan/Bug Fix/Quick Spec)를 갖춘 채팅 우선 레이아웃으로, 동일한 `.kiro/` 자산 위에서 동작합니다. 하네스 에이전트 묶음·DAG 오케스트레이션과의 매핑은 `docs/kr/agent-focus-mode.md` 참조.

## 설치되는 항목

### 에이전트

**CLI 계층**은 `agents/cli/` 아래에 JSON 에이전트를 설치합니다:
- 글로벌(`~/.kiro/agents/`): 오케스트레이션 (kiro-cli, architect, deep-researcher, devops, peer-reviewer), 리뷰 에이전트 (code-reviewer, security-reviewer, translator-docs)
- 워크스페이스(`.kiro/agents/`): build-error-resolver, database-reviewer, e2e-runner, 기술 문서 작성 에이전트. v8.0.0 에서 언어별 리뷰어 8개는 `code-reviewer` 로(언어를 감지해 해당 언어의 읽기 전용 점검을 실행), 언어별 빌드 해결자 6개는 `build-error-resolver` 로 통합됐고, article-writer 와 content-creator 는 제거됐습니다

**IDE 계층**은 `.kiro/agents/` 아래에 동일한 역할의 Markdown 에이전트를 설치합니다.

**Ponytail 주입:** Lazy senior dev 원칙(`rules/common/ponytail.md`)을 이 저장소의 **모든** 에이전트 정의에 무조건 사전 주입합니다 — CLI 에이전트는 `prompt` 필드, IDE 에이전트는 본문 — 설치는 그것을 그대로 복사합니다. 이는 무조건이며, 하네스는 ponytail을 유일한 조직화 원칙으로 유지합니다(상충 논리 없음). 그래서 글로벌 리소스 상속을 끈 상황에서도(`kiro-cli settings chat.disableInheritingDefaultResources true` — 격리된 워크스페이스에 권장) 모든 역할이 이 원칙을 받으며, steering으로만 전달하면 서브에이전트에 닿지 않는 상황이 정확히 그것일 때입니다. 산출물이 전수·정밀·절차인 역할(보안 감시, e2e 커버리지, 리서치 인용)은 주입된 요약본의 review-lens 문장과 "Never lazy about … anything explicitly requested" 조항으로 그 긴장을 스스로 해소합니다 — 정책상 누락된 결과를 보고하지 않고, 명시된 절차는 생략하지 않습니다. 주입은 멱등이며, 어느 역할이 주입되는지 보려면 `node scripts/apply-ponytail.js --list`를 실행하세요(제외 목록은 정책상 비어 있음). 문구를 수정한 뒤 재적용하려면 에이전트 파일을 되돌린 뒤 다시 실행합니다. SSOT는 `scripts/apply-ponytail.js`(`BRIEF`, 의도적으로 빈 `EXEMPT`)이고, `test/ponytail.test.js`가 전면 커버리지와 빈 EXEMPT를 강제합니다.

### 훅

**CLI 계층** (`~/.kiro/hooks/`): 독립 V3 훅 파일 2개(`pre-write-guard.json`, `pre-push-guard.json` — v1 스키마, `PreToolUse`)가 결정적 게이트 스크립트 2개를 실행합니다. `pre-write-guard.sh` 는 `write` 태그에서 하드코딩된 시크릿과 과대 쓰기를 막고, `pre-push-guard.sh` 는 `shell` 태그에서 명령 안의 `git push` 중 기본 브랜치를 갱신·삭제하는 것을 막습니다(판정 디렉터리는 `git -C`/`cd`/`cwd`, 우회는 사용자가 `KIRO_ALLOW_MAIN_PUSH=1` 환경으로 kiro-cli 를 띄운 경우만). `cross-review.sh`는 훅이 아니라 온디맨드 스크립트입니다.

**IDE 계층** (`.kiro/hooks/`): CLI 계층과 같은 게이트 스크립트 2개를 `.kiro/hooks/` 에 복사하고 `command` 액션으로 실행합니다(exit 2 는 차단):
- pre-write-guard: 크기 제한, 비밀 탐지
- git-pipeline-guard: 기본 브랜치로의 `git push`를 차단하고 branch → commit → push → PR → merge를 안내한다

v8.0.0 이전에는 이 둘이 에이전트 프롬프트(`askAgent`) 훅이었습니다. 그 방식은 도구 호출을 차단할 수 없었고, 쓰기와 셸 호출마다 프롬프트와 도구 입력 사본을 대화에 추가했습니다.

이벤트 기반 에이전트 자동화(review-on-stop, capture-lessons, changelog-on-commit)는 v2에서 제거됨 — 리뷰는 온디맨드(code-reviewer 에이전트, `cross-review.sh`), 교훈은 `lessons-learned` 스킬에, CHANGELOG 규약은 저장소 스티어링에 정의됩니다.

### 스티어링

**CLI 계층**: 글로벌 스티어링은 minimal-core(AWS/Terraform 게이트를 포함한 컴팩트 항시 digest)와 ponytail입니다. IDE 계층과 같은 코어 세트입니다. 커스텀 에이전트는 `~/.kiro/steering` 을 기본 리소스로 상속합니다. 하네스 에이전트 프롬프트에는 이미 ponytail 요약본이 들어 있으므로, 하네스 세션에서는 ponytail 이 두 번 실립니다(1.7k자). 전체 steering 사본을 유지하는 이유는 `kiro_default`나 Crew처럼 하네스 프롬프트가 없는 세션에 ponytail 을 전달하는 유일한 경로이기 때문입니다. 협업 규약(`agents/AGENTS.md` 내용, 8.3k자)은 오케스트레이터 프롬프트에 이미 들어 있으므로 steering 으로 설치하지 않습니다. 에이전트는 `skill://`을 통해 스킬을 참조합니다.

**IDE 계층** (`.kiro/steering/`):
- Always-on (v2 minimal): minimal-core (컴팩트 digest — working style·security·git pipeline·AWS/Terraform 게이트) + ponytail
- FileMatch: 파일 타입별로 로드되는 언어 특화 규칙
- 스킬은 steering 이 아니라 `.kiro/skills/` 에 디렉터리째 설치됩니다(38개 중 활성 워크로드와 맞는 것)

### 스킬

`skills/` 아래 38개 스킬 패키지는 워크로드로 태그됩니다. 공유 스킬은 companion Claude Code harness([my_harness_for_claude_code](https://github.com/TeiNam/my_harness_for_claude_code))와 동기화되며 Kiro 도구 이름과 경로에 맞게 조정됩니다. 설치는 활성 워크로드와 교집합인 스킬만 선택합니다. v5.0.0 에서 옛 모델 한계가 전제이거나(markdown-writing·strategic-compact·context-budget), 상시 규칙·Kiro 기능과 겹치거나(coding-standards·git-workflow·cost-tracking), 5.5 모델이 이미 아는 일반론인(api-design·backend-patterns·언어·프레임워크 패턴 스킬 등) 72개를 걷어 냈습니다. v7.0.0 에서는 같은 기준으로 26개를 더 걷어 냈습니다. 대상은 일반 언어·프레임워크·테스트·ML·글쓰기 지식(python/rust 패턴과 테스트, frontend-patterns, e2e-testing, deployment-patterns, pytorch-patterns, mle-workflow, article-writing 등), Kiro 기능을 다시 설명하는 스킬(agentic-loops, deep-research), 의존 대상이 사라졌거나 Kiro 형태가 아닌 스킬(lessons-learned, documentation-lookup, security-scan, 중복된 mcp-server-patterns)입니다. 설치기는 이 은퇴 스킬을 설치본에서도 `.harness-retired-*/` 로 옮깁니다(하네스가 넣은 것만).
- 핵심: readme-rule, gitignore-generator, fable-mode
- 인프라: Docker
- 데이터베이스 (NoSQL): MongoDB, DynamoDB (+ mongodb-patterns) — RDBMS 설계·마이그레이션 스킬은 별도 easy-rdbms 플러그인으로 이관
- 클라우드 / 데이터: aws-cloud, aws-sdk-patterns(boto3/JS v3/CLI v2), aws-lakehouse(S3 Tables/Iceberg/Athena/Spark), aws-etl-cdc(DMS/Glue/Kinesis/MSK/Flink), log-data-offloading(RDBMS→S3/OpenSearch), infra-version-currency(EKS/MSK 최신 버전 확인), terraform-deployment
- 백엔드: FastAPI, Prisma, Redis
- 프론트엔드: Vite, Liquid Glass, 슬라이드
- AI/LLM: Claude API, FoundationModels on-device, MCP builder
- 아키텍처 및 운영: draw.io 다이어그램, production audit
- 외부 설치(벤더링 안 함): security-audit, archify, aws-architecture-diagram, emil, superpowers TDD·검증 — [`plugins/README.md`](plugins/README.md)
- 작성: tech-writer, humanize-korean, humanize-writing
- 문서: PDF, PPTX, DOCX, XLSX 생성

### MCP

`.kiro/settings/mcp.json`(또는 CLI 글로벌의 경우 `~/.kiro/settings/mcp.json`)에 설치되는 큐레이션된 MCP 서버 카탈로그.

**클라우드 워크로드**에는 다음이 포함됩니다: terraform, aws-documentation, cloudwatch, aws-ecs (DevOps); aws-pricing, aws-billing-cost-management (FinOps). 이들은 **온디맨드 stdio 프로세스**로 실행됩니다 — 아래를 참고하세요. aws-ecs는 AWS가 호스팅하는 Amazon ECS MCP Server(프리뷰)이며, `--read-only`를 붙인 로컬 `mcp-proxy-for-aws` 프로세스를 거쳐 연결됩니다. 셸에 `AWS_REGION`이 설정되어 있어야 합니다.

전체 카탈로그(general / DevOps / FinOps / opt-in: brave-search·sentry·time 포함)와 설정 안내: `docs/kr/mcp-reference.md`.

**DevOps MCP는 상주하지 않습니다(온디맨드).** terraform + AWS 서버들은 도구가 실제 사용될 때 클라이언트가 시작하는 stdio 프로세스로 실행되며, 세션과 함께 종료됩니다 — 도구를 사용 중이 아닐 때는 `docker ps`에 아무것도 뜨지 않으며, 보안해야 할 HTTP 엔드포인트도 없습니다. 백엔드는 호스트의 `uvx`로 버전 핀된 공식 AWS `awslabs` 서버이고, AWS가 호스팅하는 ECS 서버는 `mcp-proxy-for-aws`(역시 버전 핀, `uvx`로 실행)를 통해 연결되며, terraform은 버전 핀된 이미지로 `docker run -i --rm`으로 실행됩니다. 호스트에 `uv` 필요(`brew install uv`); Docker는 terraform에만 필요합니다.

이는 `:9092`의 상주 프록시를 대체합니다. 그 프록시는 콜드스타트를 '우회'하기 위해 존재했지, 원인을 고친 것이 아니었습니다. 원래 실패는 이렇습니다: 각 서버가 버전 핀 없는 `docker run`이었고, **첫 이미지 pull이 14~20초 걸려** MCP 초기화 타임아웃을 초과했으므로 **devops MCP 전부가 한 번에 실패**했습니다. 버전을 핀하고 호스트 `uvx`로 옮기면 pull이 사라지므로, warm-cache handshake는 **로컬 서버당 0.5~3.1초**로 프록시가 필요 없습니다. 또한 범용 AWS API server도 일부러 없습니다: `awslabs.core-mcp-server`(구 `aws-core` 항목)는 upstream에서 yanked되었고, 그 제안된 대체품 `awslabs.aws-api-mcp-server`는 `aws` CLI 옆에 두 번째 mutation 경로를 추가할 것입니다. Kiro CLI V3에는 built-in `use_aws` 도구가 없으므로, `aws` CLI를 사용하세요 — 그것의 mutating subcommand는 실행 전 물어보며, 이는 mutation을 devops 에이전트의 plan → approval → execute flow 안에 유지합니다.

**범용 프록시(`--mcp-proxy`, IDE 계층).** 범용 서버들을 선택적으로 하나의 로컬 [mcp-proxy](mcp-proxy/README.md) 컨테이너에 집중화할 수 있으므로, 클라이언트가 각각 중복을 띄우지 않습니다. `mcp.json` 항목은 `{"type":"http","url":"http://localhost:9090/<server>/mcp"}`로 변환됩니다. 설치기가 자동 보장합니다: `docker ps`로 확인해 컨테이너가 없으면 `docker compose up -d mcp-proxy`를 실행하고, 이미 떠 있으면 스킵합니다. 활성 워크로드에 맞는 백엔드만 담은 **`config.generated.json`**도 생성하므로 프록시가 "필요한 것만" 서빙합니다. `127.0.0.1`로만 바인드되며 인증 없으므로 바인딩을 확대하지 마세요. Docker 미설치면 Docker 설치 후 재실행 안내, 데몬 미실행이면 시작 후 재실행 안내, `--dry-run`과 실패는 graceful하게 넘어갑니다. 자세한 것: [`mcp-proxy/README.md`](mcp-proxy/README.md), [MCP 레퍼런스](docs/kr/mcp-reference.md).

## 프로젝트 구조

```
├── install.js                  # 계층 × 워크로드 설치 관리자
├── scripts/lib/
│   ├── categories.js           # 카테고리 트리 (3단) 및 CLI 플래그 파서
│   ├── workloads.js            # 워크로드 카탈로그 및 분류
│   ├── select-assets.js        # 자산 선택 엔진 + review-backend 필터
│   ├── tiers.js                # CLI/IDE 설치 계획자
│   └── tag-assets.js           # 워크로드 태깅
├── rules/                      # 스티어링 소스 (공통 + 언어별)
├── agents/
│   ├── cli/                    # CLI 에이전트 (글로벌 + 워크스페이스)
│   ├── ide/                    # IDE 에이전트 (Markdown)
│   └── AGENTS.md               # 에이전트 협업 규약 문서 (설치하지 않음 — 오케스트레이터 프롬프트가 같은 규약을 담는다)
├── skills/                     # 38개 스킬 패키지 (워크로드 태그됨)
├── plugins/
│   ├── catalog.json            # Claude 플러그인 → Kiro 자산 브리지 카탈로그 (SSOT)
│   └── README.md               # 플러그인별 판정과 이식 규칙
├── mcp-configs/                # MCP 서버 설정
├── scripts/                    # 검증 유틸리티 (validate-agents.js, validate-models.js, validate-counts.js) + 모델 실측(eval-models.js)
├── evals/models/               # eval-models.js 픽스처 (리뷰·수리·번역 과제)
├── docs/                       # 가이드 (영어 + 한국어)
└── .kiro/                      # 이 프로젝트의 Kiro 설정
```

## CLI 참고

```
node install.js <tier> [options]

계층:
  cli                kiro-cli chat 용 설치
  ide                Kiro IDE 용 설치

옵션:
  -i, --interactive              가이드 대화형 설치 (인자 없이 TTY 실행 시 기본)
  --scope <global|workspace>     설치 범위 (기본: CLI는 global, IDE는 workspace)
  --category <list>              대분류: dev, cloud, ai, data, research, writing (콤마로 구분; 미선택 = 전체)
  --<category>= <list>           중분류 선택 (예: --dev=frontend,python; 미선택 = 전체 중분류)
  --<category>-<sub>= <list>     소분류 옵션 (예: --writing-social=voice; 소분류가 있는 중분류만)
  --workload <list|all>          저수준: 워크로드 키 직접 지정 (쉼표로 구분 또는 'all'; 레거시 표면, 카테고리와 합집합)
  --provider <anthropic|openai|mixed>  모델 프로바이더 프로필 (기본: anthropic); 역할 모델·effort 가이드·운영 노트·교차 패밀리 우선순위를 설치 에이전트에 기록. mixed = 산출물 작성 역할은 Claude 티어, 리뷰·감사 역할은 GPT-5.6(Sol/Terra)
  --cli-version 3                호환성을 위해 수용; CLI 계층은 V3 전용 (2는 거부됨)
  --review-backend <kiro|claude|cross> 코드 리뷰 라우팅 (기본: claude; cross = Claude+Codex 3-way + cross-review.sh)
  --mcp-proxy                    IDE 전용: mcp.json을 범용 mcp-proxy(:9090) 경유로 구성 + 그 컨테이너 자동 기동
                                 (DevOps/AWS MCP는 영향을 받지 않습니다 — 온디맨드 stdio로 실행되며, 컨테이너 없음)
  --target <path>                지정 디렉토리에 설치
  --dry-run                      파일을 쓰지 않고 변경 사항 미리보기
  --list                         카테고리 트리 표시
  --status                       설치 상태 표시 (설치 버전·갱신 필요 여부 포함)
```

## 문서

전체 가이드는 `docs/` 아래에 있습니다 — 영어는 `docs/en/`, 한국어는 `docs/kr/`.

| 문서 | 내용 |
|------|------|
| [워크로드 가이드](docs/kr/profile-guide.md) | tier × workload 모델, 설치 플래그, 프로필 마이그레이션 |
| [훅 레퍼런스](docs/kr/hook-reference.md) | v1 JSON 훅 포맷 (IDE 1.0 / CLI V3), 트리거, 설치되는 훅 세트 |
| [에이전트 포커스 모드](docs/kr/agent-focus-mode.md) | IDE 1.0 에이전트 포커스 모드(실험적) — 병렬 세션·workflow picker를 하네스 에이전트/오케스트레이션에 매핑 |
| [Kiro Crew](docs/kr/crew-integration.md) | Kiro Crew에서 하네스 에이전트 실행 — 이월되는 항목, 권한과 게이트 훅 변경, 남은 훅 공백, 작업 분할, 보안 |
| [플러그인](plugins/README.md) | Claude Code 플러그인을 Kiro 에 매핑(bridge / external-cli / native / incompatible) |
| [MCP 레퍼런스](docs/kr/mcp-reference.md) | 큐레이션 MCP 카탈로그 (내장 / general / DevOps / FinOps / opt-in) |
| [모델 라우팅](docs/kr/model-routing.md) | 3-티어 모델 정책(Opus/Sonnet/Haiku 5.5), 세션 전용 모델(Fable 5.2·GPT-6.x·Ergo), effort → Fable → cross-family 에스컬레이션, 2026-12 실측, 에이전트별 배정, 프로바이더 전환 |
| [스킬 카탈로그](docs/kr/skill-catalog.md) | 38개 스킬 도메인별 정리 |
| [스킬 만들기](docs/kr/creating-skills.md) | `workloads:` frontmatter로 스킬 작성·등록 |
| [Claude vs Kiro](docs/kr/claude-vs-kiro.md) | Claude Code vs Kiro CLI vs Kiro IDE — 공식 문서 기준 기능별 차이 |
| [Claude에서 마이그레이션](docs/kr/migration-from-claude.md) | Claude Code 설정을 Kiro로 변환 |
| [모델 실측 하네스](docs/kr/eval-harness.md) | `scripts/eval-models.js` — 모델을 역할별 과제로 실측(effort 수용·리뷰·수리·번역·오케스트레이션) |
| [프롬프트 템플릿](docs/kr/prompt-templates.md) | 재사용 가능한 프롬프트 템플릿 |

각 문서의 영어판은 `docs/en/`에 있습니다.

## 감사의 말

이 프로젝트는 [Everything Claude Code (ECC)](https://github.com/affaan-m/everything-claude-code)에서 큰 영감을 받았습니다. 많은 규칙, 에이전트 패턴, 스킬 구조가 ECC에서 유래했으며 Kiro IDE의 네이티브 형식(스티어링, 훅, 스킬)에 맞게 조정되었습니다.

`ponytail` 스티어링 규칙(lazy senior dev mode)은 [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail)에서 가져왔으며, 불필요한 보일러플레이트 대신 최소한의 코드를 지향해 **토큰 사용량을 줄이기 위해** 적용했습니다.

중앙 MCP 프록시는 [tbxark/mcp-proxy](https://github.com/tbxark/mcp-proxy)(MIT License, © TBXark)를 **수정하지 않은 공개 Docker 이미지**(`ghcr.io/tbxark/mcp-proxy`, `v0.43.2` 고정)로 사용합니다. 하네스는 프록시 소스가 아니라 compose 파일·설정·문서만 번들합니다.
