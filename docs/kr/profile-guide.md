# 설치 가이드

> 이 문서는 기존 프로파일 기반 모델을 대체합니다. 설치기는 이제 명명된 프로파일이 아니라
> **티어 × 카테고리 트리**(대분류 → 중분류 → 소분류)로 자산을 선택하며, 호환성을 위해 저수준
> **워크로드** 표면을 유지합니다. 처음이라면 [README](../../README.ko.md)부터 보세요.

## 모델

```
node install.js <cli|ide> [--scope global|workspace] [--category <list>] [--<category>=<list>] [--<category>-<sub>=<list>] [--workload a,b|all] [--review-backend kiro|claude|cross] [--dry-run]
```

- **티어(tier)** — `cli`(`kiro-cli chat`용, V3 엔진 전용: 태그 기반 `tools`·`permissions` 를 갖춘 V3 네이티브 JSON 에이전트, 독립 `hooks/*.json` 게이트 훅, `skill://` 스킬) 또는 `ide`(Kiro IDE용: Markdown 에이전트, `.kiro/hooks/*.json` v1 JSON 훅, 스티어링).
- **스코프(scope)** — `global`(`~/.kiro`, CLI 기본) 또는 `workspace`(프로젝트 `.kiro`, IDE 기본).
- **카테고리(category)** — 대분류(dev, cloud, ai, data, research, writing) + 중분류 드릴다운(--dev=rust,python). `core`는 항상 설치되고, 미선택 레벨은 모든 하위 옵션을 기본값으로 사용합니다. 하위 호환성을 위해 `--workload`도 저수준 워크로드 키 직접 지정으로 남아 있습니다.

## 카테고리

**카테고리 트리**로 선택합니다: 대분류(dev, cloud, ai, data, research, writing) → 중분류 → 소분류(선택). `core`는 항상 설치됩니다.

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

**선택 규칙:**
- `--category=dev,cloud` — 대분류 전체 선택.
- `--dev=rust,python` — 중분류 선택(dev 자동 활성화).
- `--dev=apple` — Apple 플랫폼 선택(드릴다운 없음; [swift]로 매핑).
- 미선택 레벨은 모든 하위 옵션 기본값.
- `--workload=<키,...>` — 저수준 워크로드 키 직접 지정(레거시 표면, 카테고리와 합집합).

**클라우드 워크로드 상세:** `cloud` 카테고리는 AWS DevOps(IaC·컨테이너화·관측성)와 통합(메시징)을 다룹니다. FinOps(청구/가격 MCP·비용 추적)는 별도 `finops` 워크로드로 분리되어 `--cloud=finops`로 선택합니다(`--category=cloud`에는 자동 포함). cloud 스위트에는 **데이터 엔지니어링**: S3 Tables / Iceberg / Athena 레이크하우스, DMS/Glue/Kinesis/MSK/Flink ETL & CDC, RDBMS→S3/OpenSearch 로그 오프로딩, EKS/MSK 버전 최신성 확인, Terraform 배포가 포함됩니다([aws-cloud](../../skills/aws-cloud/SKILL.md), [aws-lakehouse](../../skills/aws-lakehouse/SKILL.md), [aws-etl-cdc](../../skills/aws-etl-cdc/SKILL.md), [log-data-offloading](../../skills/log-data-offloading/SKILL.md), [terraform-deployment](../../skills/terraform-deployment/SKILL.md) 참고).

**레거시 워크로드 표면:** `--workload=<키,...>|all`은 저수준 직접 워크로드 키 지정을 계속 지원합니다. 카테고리 선택과 합집합됩니다. 숨은/고립 워크로드 키는 없습니다 — 모든 워크로드가 카테고리 트리에서 도달 가능하며, `scripts/lib/categories.js`의 커버리지 테스트가 이를 강제합니다.

## 예시

```bash
# Rust 백엔드, Kiro 네이티브 리뷰, 워크스페이스
node install.js cli --scope workspace --dev=rust --review-backend kiro

# 클라우드 / IaC 작업 (DevOps + FinOps + 데이터 엔지니어링)
node install.js cli --scope global --category=cloud

# IDE 프로젝트: TypeScript + 프론트엔드
node install.js ide --dev=frontend,nodejs

# 데이터 엔지니어링: DynamoDB + AWS 분석
node install.js cli --scope workspace --data=dynamodb,aws-analytics

# 여러 전문 영역 조합
node install.js ide --category=dev,cloud --dev=python --review-backend claude

# 저수준 워크로드 직접 지정 (레거시, 하위 호환성)
node install.js cli --scope global --workload rust,mongodb,cloud
```

## 리뷰 백엔드

`--review-backend`는 코드 리뷰에만 적용됩니다:

- `claude`(기본) — 리뷰를 `peer-reviewer`로 라우팅하여 터미널 Claude Code(`claude -p`)로 교차 모델 검토를 받습니다(Kiro + Claude, 2-way).
- `cross` — `claude`와 동일하게 라우팅하되, `peer-reviewer`가 Claude Code(`claude -p`)와 Codex CLI(`codex`) **양쪽**을 모아 Kiro + Claude + Codex 3-way로 종합하고, 온디맨드 `cross-review.sh`(`bash .kiro/hooks/cross-review.sh`)를 설치합니다. 자동 훅이 아닌 선택 실행이며, 각 외부 CLI는 없으면 graceful하게 건너뜁니다.
- `kiro` — 네이티브 Kiro 리뷰어 에이전트(code-reviewer, security-reviewer, database-reviewer, doc-clarity-reviewer)를 설치합니다.

프로그래밍·빌드·오케스트레이터 에이전트는 이 토글과 무관하게 항상 Kiro 네이티브입니다.

## 오케스트레이터 모델

`kiro-cli` 오케스트레이터(CLI global 전용)는 **deep-reasoning 능력 티어**로 배정되며, 기본으로 **`claude-opus-5.5`**를 씁니다. CLI 글로벌 설치는 `chat.defaultModel` 도 이 모델로 맞춥니다 — 핀이 없는 에이전트(`kiro_default`, Crew)가 서비스 기본값인 이전 세대로 떨어지지 않게 하기 위해서입니다(`--target` 설치는 명령을 보여만 줍니다). 기본 effort 는 `high` 입니다. 더 깊은 추론이 필요하면 순서대로 올리세요:

- `/effort xhigh` → `max`(또는 `kiro-cli chat --effort max`) — 현 세션만(V3 는 기본값으로 저장하지 않음). 2026-12 실측에서 `max` 는 같은 결과에 크레딧·시간을 몇 배 더 썼으므로 기본값으로 두지 않습니다
- `kiro-cli settings chat.modelDefaults '<json>'` — 모델별 기본값. 이 설정은 객체 전체를 교체하므로, 설치기는 프로바이더가 쓰는 모든 모델을 담은 명령 하나를 출력한다
- 승인된 Enterprise 프로필이면 Fable 5.2 세션(`kiro-cli chat --model claude-fable-5.2`, `fable-mode` 스킬), 그다음은 다른 모델 패밀리

상세한 모델 라우팅 정책, 에이전트 전체 티어 배정, 프로바이더별 매핑은 [모델 라우팅](model-routing.md)을 참조하세요.

## 글로벌 ↔ 워크스페이스 상속

워크스페이스 설치는 글로벌에 이미 설치된 파일과 바이트 단위로 동일한 파일을 상속(스킵)하므로, `--scope workspace`는 글로벌 베이스라인과 다른 것만 추가합니다. `node install.js --status --scope global`로 글로벌 매니페스트를 확인하세요 — 설치된 하네스 버전(`sourceVersion`, `package.json`에서 기록)과 현재 소스 대비 **갱신 필요(outdated)** 여부도 함께 표시합니다.

## 설치되는 항목

`core` 자산은 항상 설치됩니다. 나머지는 선택한 카테고리를 따릅니다.

### CLI 계층 (`kiro-cli chat`)

V3 네이티브 JSON 에이전트(태그 기반 `tools` + 능력 기반 `permissions`), 점진적 `skill://` 리소스로 읽는 스킬, 상시 스티어링, 게이트 훅 2개를 설치합니다. Kiro CLI V3 엔진이 필요합니다: `kiro-cli settings chat.agentEngine v3`, 한 세션만 쓰려면 `kiro-cli --v3`.

| 범위 | 에이전트 |
|---|---|
| **글로벌**(`~/.kiro/agents/`), 항상 | kiro-cli(오케스트레이터), architect, deep-researcher, peer-reviewer, refactor-cleaner, translator-docs |
| 글로벌, `cloud` 워크로드 | devops |
| 글로벌, `--review-backend kiro` | code-reviewer, security-reviewer |
| **워크스페이스**(`.kiro/agents/`), 항상 | build-error-resolver, e2e-runner |
| 워크스페이스, `report` 워크로드 | tech-doc-writer, doc-quality-detector, tech-fidelity-auditor, tech-writer-monolith(`tech-writer` 스킬용) |
| 워크스페이스, `--review-backend kiro` | database-reviewer(`mongodb`·`dynamodb` 워크로드), doc-clarity-reviewer(`report` 워크로드) |

게이트 훅과 오케스트레이터는 글로벌 범위에서만 설치됩니다. 글로벌 설치는 Kiro CLI 설정을 바꾸는 명령 두 개도 실행합니다: `kiro-cli agent set-default kiro-cli` 와 `kiro-cli settings chat.defaultModel <오케스트레이터 모델>`. `--target` 을 주면 명령을 보여만 줍니다.

### IDE 계층 (Kiro IDE)

역할이 같은 Markdown 에이전트(`kiro-cli` 오케스트레이터 제외), 훅 파일, 스티어링, 스킬 디렉터리 전체를 워크스페이스 `.kiro/` 에 설치합니다. IDE 는 설명이 맞을 때 스킬을 불러오고, `/스킬명` 으로 직접 부를 수도 있습니다.

### 스티어링

- **두 계층 모두, 상시:** `minimal-core.md`(작업 방식, 의존성, 보안, git 파이프라인, AWS·Terraform 게이트)와 `ponytail.md`.
- **IDE 만, 파일 종류별:** 선택한 언어마다 규칙 파일 하나(`fileMatch`).
- CLI 설치는 `agents/AGENTS.md` 를 복사하지 않습니다. 협업 규약이 오케스트레이터 프롬프트에 이미 있기 때문입니다. 하네스 에이전트 프롬프트에는 짧은 ponytail 요약도 들어 있습니다. 그래도 전체 스티어링 사본을 두는 이유는, 하네스 프롬프트가 없는 세션(`kiro_default`, Crew)에 ponytail 이 닿는 유일한 경로이기 때문입니다.

### 훅

두 계층은 도구 호출 직전에 같은 게이트 스크립트 2개를 실행하고, 종료 코드 2 면 호출을 막습니다. `pre-write-guard` 는 하드코딩된 시크릿과 지나치게 큰 쓰기를 막습니다. `pre-push-guard`(IDE 에서는 `git-pipeline-guard`)는 기본 브랜치를 갱신하거나 삭제하는 `git push` 를 막습니다. 스크립트에는 `bash` 와 `python3` 가 필요하며, `python3` 가 없으면 모든 호출을 통과시킵니다. 트리거, 우회 변수, 한계는 [훅 레퍼런스](hook-reference.md)에 있습니다.

### 스킬

스킬에는 워크로드 태그가 있고, 설치기는 맞는 것만 복사합니다. 전체 목록은 [스킬 카탈로그](skill-catalog.md)에 있습니다. 공유 스킬은 짝이 되는 Claude Code 하네스 [my_harness_for_claude_code](https://github.com/TeiNam/my_harness_for_claude_code) 와 동기화하고 Kiro 도구 이름과 경로에 맞게 고칩니다. 상위 저장소에서 직접 받는 스킬은 [플러그인](../../plugins/README.md)에 정리했습니다.

## 기존 파일, 업데이트, 제거

설치기는 자신이 쓴 모든 파일을 대상 `.kiro` 디렉터리의 `.harness-manifest.json` 에 기록합니다.

**기존 파일은 백업 없이 덮어씁니다.** 하네스 파일과 이름이 같은 파일은 교체됩니다. 이름이 다른 파일은 그대로 둡니다. 먼저 `.kiro` 디렉터리를 커밋하거나 복사해 두고, `--dry-run` 으로 어떤 파일이 쓰이는지 확인하세요.

**`settings/mcp.json` 은 합칩니다(IDE 계층).** 직접 추가하거나 고친 서버와 다른 설정은 그대로 두고, 하네스가 넣은 뒤 손대지 않은 서버만 갱신하거나 뺍니다. 이름이 겹치면 직접 쓴 서버가 우선합니다. 파일이 올바른 JSON 이 아니면(주석 포함) 건드리지 않고 경고합니다.

**설치기를 다시 실행하면 이전 설치를 교체합니다.** 매니페스트에 있는 파일을 직접 고친 것까지 모두 지운 뒤 새 선택을 씁니다. 유지할 카테고리를 매번 전부 적으세요. 업데이트하려면 클론에서 `git pull` 하고 설치 명령을 다시 실행합니다. `node install.js --status`(`~/.kiro` 는 `--scope global` 추가)는 설치본이 소스보다 오래됐는지 보여 줍니다.

**은퇴한 스킬은 지우지 않고 옮깁니다.** 하네스가 더는 배포하지 않는 스킬은 같은 디렉터리의 `.harness-retired-<시각>/` 로 옮깁니다. 직접 만들었거나 다른 곳에서 설치한 스킬은 건드리지 않습니다.

**제거 명령은 없습니다.** 설치를 걷어 내려면 매니페스트에 적힌 파일을 지웁니다. `.kiro` 가 있는 디렉터리(프로젝트, 글로벌 설치면 홈 디렉터리)에서 실행하세요:

```bash
node -e '
const fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[1]);
const manifest = path.join(root, ".harness-manifest.json");
const { managedFiles, mcpServers = {} } = JSON.parse(fs.readFileSync(manifest, "utf8"));
for (const f of managedFiles) fs.rmSync(path.join(root, f), { force: true });
const mcp = path.join(root, "settings/mcp.json");
if (fs.existsSync(mcp)) {
  const config = JSON.parse(fs.readFileSync(mcp, "utf8"));
  for (const [name, def] of Object.entries(mcpServers))
    if (JSON.stringify(config.mcpServers?.[name]) === JSON.stringify(def)) delete config.mcpServers[name];
  fs.writeFileSync(mcp, JSON.stringify(config, null, 2) + "\n");
}
fs.rmSync(manifest);
' .kiro
```

`settings/mcp.json` 에서는 하네스가 넣은 서버만 빼고, 빈 디렉터리는 남습니다. 글로벌 설치를 걷어 낸 뒤에는 `kiro-cli agent set-default <이름>` 으로 다른 기본 에이전트를 고르고, `kiro-cli settings --delete chat.defaultModel` 로 모델 설정을 지우세요.

## MCP

IDE 계층은 큐레이션된 MCP 서버를 `.kiro/settings/mcp.json` 에 씁니다. CLI 계층은 `mcp.json` 을 만들지 않고, 에이전트가 각자 `mcpServers` 를 갖습니다.

**클라우드 워크로드**에는 다음이 포함됩니다: terraform, aws-documentation, cloudwatch, aws-ecs (DevOps); aws-pricing, aws-billing-cost-management (FinOps). 이들은 **온디맨드 stdio 프로세스**로 실행됩니다 — 아래를 참고하세요. aws-ecs는 AWS가 호스팅하는 Amazon ECS MCP Server(프리뷰)이며, `--read-only`를 붙인 로컬 `mcp-proxy-for-aws` 프로세스를 거쳐 연결됩니다. 셸에 `AWS_REGION`이 설정되어 있어야 합니다.

전체 카탈로그(general / DevOps / FinOps / opt-in: brave-search·sentry·time 포함)와 설정 안내: [mcp-reference.md](mcp-reference.md).

**DevOps MCP는 상주하지 않습니다(온디맨드).** terraform + AWS 서버들은 도구가 실제 사용될 때 클라이언트가 시작하는 stdio 프로세스로 실행되며, 세션과 함께 종료됩니다 — 도구를 사용 중이 아닐 때는 `docker ps`에 아무것도 뜨지 않으며, 보안해야 할 HTTP 엔드포인트도 없습니다. 백엔드는 호스트의 `uvx`로 버전 핀된 공식 AWS `awslabs` 서버이고, AWS가 호스팅하는 ECS 서버는 `mcp-proxy-for-aws`(역시 버전 핀, `uvx`로 실행)를 통해 연결되며, terraform은 버전 핀된 이미지로 `docker run -i --rm`으로 실행됩니다. 호스트에 `uv` 필요(`brew install uv`); Docker는 terraform에만 필요합니다.

이는 `:9092`의 상주 프록시를 대체합니다. 그 프록시는 콜드스타트를 '우회'하기 위해 존재했지, 원인을 고친 것이 아니었습니다. 원래 실패는 이렇습니다: 각 서버가 버전 핀 없는 `docker run`이었고, **첫 이미지 pull이 14~20초 걸려** MCP 초기화 타임아웃을 초과했으므로 **devops MCP 전부가 한 번에 실패**했습니다. 버전을 핀하고 호스트 `uvx`로 옮기면 pull이 사라지므로, warm-cache handshake는 **로컬 서버당 0.5~3.1초**로 프록시가 필요 없습니다. 또한 범용 AWS API server도 일부러 없습니다: `awslabs.core-mcp-server`(구 `aws-core` 항목)는 upstream에서 yanked되었고, 그 제안된 대체품 `awslabs.aws-api-mcp-server`는 `aws` CLI 옆에 두 번째 mutation 경로를 추가할 것입니다. Kiro CLI V3에는 built-in `use_aws` 도구가 없으므로, `aws` CLI를 사용하세요 — 그것의 mutating subcommand는 실행 전 물어보며, 이는 mutation을 devops 에이전트의 plan → approval → execute flow 안에 유지합니다.

**범용 프록시(`--mcp-proxy`, IDE 계층).** 범용 서버들을 선택적으로 하나의 로컬 [mcp-proxy](../../mcp-proxy/README.md) 컨테이너에 집중화할 수 있으므로, 클라이언트가 각각 중복을 띄우지 않습니다. `mcp.json` 항목은 `{"type":"http","url":"http://localhost:9090/<server>/mcp"}`로 변환됩니다. 설치기가 자동 보장합니다: `docker ps`로 확인해 컨테이너가 없으면 `docker compose up -d mcp-proxy`를 실행하고, 이미 떠 있으면 스킵합니다. 활성 워크로드에 맞는 백엔드만 담은 **`config.generated.json`**도 생성하므로 프록시가 "필요한 것만" 서빙합니다. `127.0.0.1`로만 바인드되며 인증 없으므로 바인딩을 확대하지 마세요. Docker 미설치면 Docker 설치 후 재실행 안내, 데몬 미실행이면 시작 후 재실행 안내, `--dry-run`과 실패는 graceful하게 넘어갑니다. 자세한 것: [`mcp-proxy/README.md`](../../mcp-proxy/README.md), [MCP 레퍼런스](mcp-reference.md).

## CLI 레퍼런스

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

## 프로파일에서 마이그레이션

| 구 프로파일 | 새 대응 |
|------------|---------|
| `install.js global` | `install.js cli --scope global` |
| `install.js developer` | `install.js cli --scope workspace --dev=<사용 언어>` |
| `install.js backend` | `install.js cli --scope workspace --category=dev --dev=rust,python,go` |
| `install.js frontend` | `install.js ide --dev=frontend` |
| `install.js full` | `install.js cli --scope global --category=dev,cloud,ai,data,research,writing` |
