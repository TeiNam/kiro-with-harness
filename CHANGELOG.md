# Changelog

이 프로젝트의 주요 변경 사항을 **날짜별(YYYY-MM-DD)** 로 기록합니다.
형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르되, 버전 대신 날짜 섹션으로 정리합니다.

## 2026-12-26 — v8.1.0

### Added

- **`LICENSE`(MIT)와 `THIRD_PARTY_NOTICES.md`.** MIT 는 이 저장소가 직접 만든 부분에만 적용된다. ECC·im-not-ai·ponytail·frontend-slides 에서 온 파일은 원저작자의 MIT 고지를 따로 적었다.
- `docs/{en,kr}/kiro-compatibility.md`·`development.md`, README 데모 GIF 와 흐름도, 일본어 README(`README.ja.md`).

### Changed

- **README 를 첫 방문자용으로 다시 썼다.** 한국어판은 `README-KR.md` → `README.ko.md`. 설치 항목·MCP·CLI 레퍼런스는 `docs/{en,kr}/profile-guide.md` 로 옮기고, 기존 파일을 백업 없이 덮어쓴다는 것과 업데이트·제거 방법을 새로 적었다. `validate-counts.js` 의 README 패턴도 맞췄다.
- 문서 사실 정정: CLI 티어는 `mcp.json` 을 만들지 않는다, 글로벌에 `refactor-cleaner` 가 설치된다, `devops` 는 `cloud` 워크로드에서만, 리뷰어는 `--review-backend kiro` 에서만 설치된다.

### Fixed

- **IDE 설치가 사용자의 `settings/mcp.json` 을 지우던 것.** 처음 설치할 때도, 다시 설치할 때도 파일을 통째로 새로 써서 직접 추가한 MCP 서버가 사라졌다. 이제 합친다(`scripts/lib/mcp-merge.js`). 하네스가 넣은 서버는 매니페스트 `mcpServers` 에 적고, 손대지 않은 것만 갱신하거나 뺀다. 이름이 겹치면 사용자 서버가 우선하고, 올바른 JSON 이 아니면 건드리지 않고 경고한다. `mcp.json` 은 더는 `managedFiles` 에 들지 않는다.

## 2026-12-24 — v8.0.0

### Removed

- **BREAKING: 에이전트 16개 제거 (CLI 33 → 17).** 언어별 리뷰어 8개(cpp·flutter·go·java·kotlin·python·rust·typescript)는 `code-reviewer` 로, 언어별 빌드 리졸버 6개(cpp·go·java·kotlin·pytorch·rust)는 `build-error-resolver` 로 합쳤다. 리뷰어들은 권한이 기본 git 명령뿐이라 프롬프트가 시키는 `go vet`·`cargo clippy`·`mvn verify` 를 단독 실행 시 하나도 묻지 않고 돌릴 수 없었고, 나머지는 모델이 아는 일반론이었다. 리졸버는 권한이 범용과 거의 같았다. `article-writer`·`content-creator` 는 v7.0.0 에서 지운 글쓰기 스킬과 같은 이유로 뺐다. 기존 설치본의 파일은 매니페스트 정리로 지워진다.
  - `code-reviewer` 에 옮긴 것: 언어별 읽기 전용 진단 명령표와 그 허용 규칙(테스트·JVM 빌드는 확인), Rust·Java/Kotlin·C++·Dart 점검 항목, PR 실제 base 로 범위를 정하는 절차(`gh`/`gt pr view`), AI 생성 코드의 불필요한 추상화 점검, CRITICAL 보안 발견 시 `security-reviewer` 권고. HIGH 판정은 언어 리뷰어의 "차단" 대신 `code-reviewer` 의 "경고"를 따른다.
  - `build-error-resolver` 에 옮긴 것: Java/Kotlin·C++·Dart·PyTorch 환경 진단 행, `go mod` 읽기 명령과 `./mvnw` 허용, 아무것도 지우지 않는 복구 절차(캐시 삭제·`go clean`·`cargo clean`·의존성 설치는 확인). 자기 deny(`rm -rf`)에 걸리던 복구 명령과 끝나지 않는 `spring-boot:run` 을 뺐다.
- **`rules/common` 의 설치되지 않던 8개 파일**(agents·coding-style·development-workflow·patterns·performance·product·security·testing). 어디에도 설치되지 않았고 `product.md` 는 minimal-core 와 정면으로 모순("터미널 실행 금지"), `agents.md` 는 없는 에이전트를 가리켰다. `rules/README.md` 는 현재 구조로 다시 썼다.

### Changed

- **언어 규칙 11개를 언어당 digest 한 파일(`rules/<lang>/rules.md`)로.** 85~95% 가 일반론이었고 매칭 파일을 열 때마다 1~4k 토큰이 붙었다. 하우스 규약(uv·ruff, 포매터·린터), 안전 규칙, 최신 사실만 남기며 결함을 고쳤다: Python 경로 검증의 `startswith` 접두사 버그 → `is_relative_to`, Go `HasPrefix` 경로 검증 → `os.OpenRoot`, Go 1.22~1.25 관용구(`wg.Go`·`b.Loop`·루프 변수), black/isort → ruff format, Zod 4 `z.email()`, JUnit 6·Testcontainers 2, Kotlin `runCatching` 이 `CancellationException` 을 삼키는 것·`security-crypto` 폐기·Compose strong skipping, Swift 6.2 MainActor 기본·`.xcconfig` 에 시크릿 금지, PHP PER-CS 3.0, `clang-tidy -p build`, FluentAssertions v8 상용 라이선스. fileMatch: TypeScript 규칙이 `.js` 에 로드되지 않던 것, Kotlin `.kts`·C++ `.h` 과매칭을 고쳤다.
- **IDE 훅 2개를 CLI 와 같은 게이트 스크립트의 command 액션으로.** 이전 agent(`askAgent`) 액션은 도구 호출을 막지 못하면서 쓰기·셸 호출마다 프롬프트와 입력 사본을 대화에 쌓아 크레딧을 썼다. 이제 `.kiro/hooks/pre-write-guard.sh`·`pre-push-guard.sh` 를 워크스페이스에 함께 설치하고 exit 2 로 막는다(kiro.dev IDE hooks 문서·IDE 확장 코드로 확인, IDE 실기 실행은 하지 않았다). 글로벌 CLI 설치본에 같은 스크립트가 있어도 워크스페이스 사본을 건너뛰지 않는다(`noDedup`, 교차 리뷰 지적 — 건너뛰면 훅이 없는 파일을 부른다).
- **오케스트레이터 권한을 프롬프트와 맞췄다.** "읽기 전용만 사전 승인"이라던 프롬프트와 달리 묻지 않고 실행되던 `npm`/`cargo`/`uv publish`, 전역·`pip` 설치, `main`/`master` 를 지정한 push, `osascript`·`defaults write`, 쓰기 메서드·본문이 있는 `curl`(`-X POST`·`-XPOST`·`--request POST`·`-d`·`--data*`·`--json`·`-F`·업로드)을 확인으로 옮겼다(`--request GET` 같은 읽기는 그대로). 서브에이전트도 부모 정책을 따르므로 함께 좁혀진다. `aws-ecs`(v5.1.0 부터 `--read-only` 프록시) MCP 를 오케스트레이터·devops 읽기 허용에 넣었다. 읽기 전용 에이전트 4종의 `git merge*` 차단이 `git merge-base` 까지 막던 것을 고쳤다.
- **에이전트 사실 결함.** peer-reviewer 의 `claude -p --permission-mode plan` 은 plan 모드에서도 셸을 돌린다 → `--tools "Read,Grep,Glob"`, 더 안전한 `dontAsk` 를 막던 deny 제거. security-reviewer OWASP Top 10:2025 목록·`eslint --plugin` 은 규칙을 켜지 않음. refactor-cleaner 의 관리 중단된 depcheck 제거·허용되지 않은 커밋 지시 → 보고. e2e-runner `networkidle`·`page.click()` 설명·`agent-browser` 허용·관계없는 knip 류 허용 제거. database-reviewer Motor 지원 종료·DynamoDB 10GB 는 LSI 테이블만. architect 의 쓸 수 없는 ADR 파일 지시·Redis 벡터 지표 오류·프로젝트와 무관한 예시 블록. translator-docs·devops IDE 판의 빠진 문구.
- **모델:** `claude-sonnet-5.6`(Experimental, US 전용)을 `SESSION_ONLY_MODELS` 에. Kiro 는 Opus 5.6 을 서빙하지 않는다. effort·티어 설명 주석을 실제 값(`high`, 안 → 위 → 옆)과 맞췄다.

### Fixed

- **`pre-write-guard.sh` 가 흔한 시크릿 형태를 놓치던 것.** `DB_PASSWORD="…"`·`OPENAI_API_KEY="…"`·`client_secret: "…"`(키 앞 `PREFIX_`)와 GitHub fine-grained PAT(`github_pat_`)를 잡는다. 회귀 테스트 추가.
- **push 차단 안내가 GitHub `gh` 만 가리키던 것** → `<forge CLI>`(GitHub `gh`, Gitea `gt`). `git-workflow.md` 의 "일부만 요청해도 파이프라인 끝까지 진행" 문단이 "요청할 때만 커밋"과 충돌하던 것도 고쳤다.

## 2026-12-24 — v7.0.0

### Removed

- **BREAKING: 스킬 26개 제거 (64 → 38).** Kiro 기본 기능이나 현재 모델이 이미 하는 것, 또는 기대는 대상이 없는 것이다. 설치기는 기존 설치본에서 이들을 `.harness-retired-*/` 로 옮긴다(`RETIRED_SKILLS`).
  - Kiro 기능과 겹침·대상 없음: `agentic-loops`(`/goal`·리뷰 루프는 Kiro 기본), `deep-research`(`deep-researcher` 에이전트 + 내장 web 도구, exa·brave MCP 는 IDE 프록시에만 있음), `lessons-learned`(근거였던 `capture-lessons` 훅·`/lessons` 명령은 v2 에서 제거, crew 를 쓰면 crew lessons), `documentation-lookup`(CLI 티어는 Context7 MCP 를 설치하지 않는다), `security-scan`(AgentShield 는 Claude Code 설정을 검사한다), `mcp-server-patterns`(`mcp-builder` 와 중복).
  - 모델이 아는 일반론: `python-patterns`·`python-testing`·`rust-patterns`·`rust-testing`·`frontend-patterns`·`e2e-testing`·`deployment-patterns`·`architecture-decision-records`·`codebase-onboarding`·`ai-regression-testing`·`cost-aware-llm-pipeline`·`mle-workflow`·`pytorch-patterns`·`analysis-methodology`·`dashboard-builder`·`article-writing`·`content-engine`·`crosspost`·`brand-guidelines`·`video-editing`.
  - 이 스킬을 가리키던 에이전트 프롬프트(e2e-runner·python-reviewer·rust-*·typescript-reviewer, CLI·IDE)·rules·워크로드 설명·남은 스킬의 Related 링크를 정리했다.
  - 은퇴 판정에 "이전 매니페스트가 관리하던 workloads 태그 스킬"을 더했다. `analysis-methodology` 는 `origin: custom` 으로 배포돼 origin 만 보면 옮겨지지 않았다(교차 리뷰 지적). workloads 가 없는 외부 재설치본은 여전히 둔다.

### Changed

- **남은 스킬 38개를 최신 공식 문서·모델과 대조해 고쳤다(deep-researcher 6개 그룹, 패치 약 140건).** 주요 항목:
  - 모델: Claude API·Bedrock 의 최신은 Opus 5.6·Sonnet 5.6(2026-12-21). `claude-api`(모델 표·기본값·effort·breaking change 표·예제 ID, `budget_tokens` 예제 → adaptive, Agent SDK 절을 실제 `claude-agent-sdk` 로, 배치 결과의 실패 분기, `APIStatusError`, SDK 가 읽지 않는 `ANTHROPIC_MODEL`)와 `aws-bedrock`(5.6 ID·inference profile, In-Region 없음, Fable 5.2 `eu.*`)을 5.6 으로. Kiro 는 아직 5.5 만 서빙해 하네스 모델 정책은 그대로다(`model-policy.js` 에 주석).
  - 보안: `aws-cloud` IAM 토큰 연결을 `sslmode=verify-full`, FastAPI `X-XSS-Protection: 0`, Vite `server.fs.deny` 가 기본 목록을 통째로 교체한다는 것·`cors: true` 위험, docker 예시 이미지 `node:22.24-alpine3.25`(Alpine 3.20 EOL).
  - 실행되지 않던 예제: DuckDB 2.0 열린 결과 잠금·`to_arrow_reader`, DynamoDB on-demand `ThrottlingException`·정의 안 된 예외 이름, MongoDB `ObjectId` import, structlog 로그 유실, moto `mock_aws`, Vite library mode CJS 확장자·CSS 파일명·`.d.cts`, rollup-plugin-visualizer 에 없는 `enforce`, `server.hmr.clientPort` → `server.ws`, frontend-slides 템플릿 TypeError·노트 없는 슬라이드.
  - 틀린 사실: S3 Tables 쿼터·압축 기본값·Iceberg V3 요구 버전, Athena DuckDB 엔진(preview) 과금, kubelet skew 3 마이너, Terraform DynamoDB 잠금 deprecated, Motor 지원 종료 2027-05-14, Prisma `@updatedAt` 은 `updateMany` 에서도 갱신·P3006 의미·Prisma 5+ `WhereUniqueInput`(Prisma ORM 8 은 범위 밖으로 명시), Redis `SETEX` → `SET … EX`·redlock 라이브러리, `@vitejs/plugin-react` v6 는 Oxc, `hotUpdate` v6, Obsidian `trashFile` 반환값, FoundationModels 4,096 토큰은 세션 단위, QuickSight → Quick Sight, readme-rule 의 `requires-python`·없는 `ui-demo` 스킬.

## 2026-12-24 — v6.1.0

### Fixed

- **Kiro Crew 에서 글로벌 에이전트 8개의 allow 규칙이 모두 빠지던 것.** crew(0.16.1)의 KAS 투영은 `permissions.policies` 프리셋이 있으면 그 프리셋과 옆의 allow 규칙을 함께 버린다(`kiro_crew/acp/kas_permissions.py`). 그래서 crew 에서 kiro-cli·architect·code-reviewer·deep-researcher·devops·refactor-cleaner·security-reviewer·translator-docs 의 모든 도구 호출이 먼저 물었다. 명시 `rules` 가 이미 읽기 명령을 담고 있어 `read-only-shell` 프리셋을 빼고, 프리셋이 주던 `rustup` 조회만 오케스트레이터 허용에 더했다. crew 투영 코드로 33개 에이전트를 돌려 빠지는 규칙이 없음을 확인했다. security-reviewer 프롬프트가 시키는 `npm audit`·`npm audit --*` 는 명시 allow 로 옮기고 `npm audit fix*` 는 확인으로 뒀다(교차 리뷰 지적). 프리셋이 돌아오면 `test/cli-v3.test.js` 가 실패한다.
- **crew 자체 에이전트에 게이트 훅이 걸리지 않던 것.** crew 는 `~/.kiro/hooks/*.json` 을 읽지 않고, 실행 가능한 `*.sh` 를 앞 5줄의 `# event:`·`# matcher:` 헤더로 자동 가져온다(헤더가 없으면 모든 도구에 건다). 실측: 가짜 GitHub 토큰 쓰기가 kiro-cli 단독에서는 `pre-write-guard` 에 막혔고 crew 에서는 써졌다. `pre-write-guard.sh`·`pre-push-guard.sh` 에 JSON 훅과 같은 event·matcher 헤더를 넣고 설치기가 mode 755 로 쓴다(`cross-review.sh` 는 mode 644 로 써서 예전 설치본의 실행 비트도 지운다 — 실행 가능하면 crew 가 모든 도구 호출마다 돌린다). crew 코드로 계산한 가져오기 결과가 두 가드(`write`·`shell`)와 일치한다. crew 는 게이트웨이 시작 때 반영한다(데스크톱 앱이면 Settings → About → Restart gateway).

### Changed

- **오케스트레이터 프롬프트에 "Under Kiro Crew" 절.** 턴 안의 전문가 위임은 `invoke_sub_agent`, 턴을 넘기거나 별도 `cwd`·worktree 가 필요한 일은 `spawn_run`, 반복 작업은 Crew cron, lessons 는 crew 가 맡는다. 하네스 에이전트로 연 crew 채팅에서는 게이트 훅이 돌지 않는다는 것도 적었다. `agents/AGENTS.md` 도 같이 고쳤다.
- **`SESSION_ONLY_MODELS` 에 Grok 4.7.** 2.7x(200K 초과 5.4x), 500K 컨텍스트. 하네스 실측이 없고 천장 티어 Opus 5.5(2.0x)보다 비싸 배정하지 않는다. 기존 3티어(Opus·Sonnet·Haiku 5.5, GPT-5.6 Sol·Terra·Luna)는 kiro.dev/docs/models 기준으로 그대로다.
- **`docs/{en,kr}/crew-integration.md` 를 실측 기준으로 다시 썼다.** crew 로 넘어가는 것·하네스가 바꾼 것·남은 공백(하네스 에이전트로 연 crew 채팅에는 게이트 훅이 없다)·crew 기본값으로 두는 설정(`skills.extra_paths`·light tier·`agent.default_agent`).

## 2026-12-24 — v6.0.0

### Changed

- **BREAKING: Node.js 최소 버전 18 → 22.12 (`engines.node: ">=22.12"`).** 개발 의존성 fast-check 5 가 Node 22.12 이상을 요구한다. 5.x 는 CommonJS 번들을 없앴고, 이 저장소의 `require('fast-check')` 는 Node 22.12 부터 기본으로 켜진 `require(esm)` 으로 동작한다. README 배지도 `22.12+` 로 바꿨다.
- **fast-check 4.8.0 → 5.0.1.** v5 에서 `fc.assert` 가 항상 `Promise<void>` 를 반환하므로 속성 테스트 7개 파일의 15곳을 `return fc.assert(...)` 로 바꿨다. `return` 이 없으면 실패가 해당 테스트가 아니라 파일 단위 unhandled rejection 으로만 잡힌다.

## 2026-12-19 — v5.1.0

### Added

- **IDE 에이전트를 CLI 판과 같은 권한·도구로 (`scripts/sync-ide-agents.js`).** IDE 1.0 과 CLI V3 는 같은 에이전트 형식인데, IDE 판 31개에는 `permissions` 가 하나도 없어 CLI 의 deny(`rm -rf`, force push, `terraform … -auto-approve` 등)와 ask 가 IDE 에서 빠져 있었다. 리뷰어 9종은 `tools: ["read"]` 라 프롬프트가 시키는 `git diff`·린트를 못 돌렸고, devops 는 MCP 도구를 하나도 볼 수 없었다. 스크립트가 CLI JSON 을 단일 출처로 IDE frontmatter 의 `tools`(CLI 전용 `knowledge` 제외)·`permissions`·`includeMcpJson` 을 쓴다. 본문은 그대로 둔다. 없던 `build-error-resolver.md` 도 만들었다. Markdown 에이전트를 Kiro 에 실제로 올려 권한이 적용되는 것을 확인했다(커밋·래퍼는 거부, `-auto-approve` 는 차단). 어긋나면 `test/ide-agents-sync.test.js` 가 실패한다.
  - IDE 에서는 서브에이전트 자신의 allow 가 부모 세션(사용자 `permissions.yaml`)이 허용할 때만 효력이 있다 — deny·ask 는 그대로 적용된다(subagents 문서).

### Changed

- **CLI 글로벌 steering 에 ponytail 복원.** v5.0.0 에서 에이전트 프롬프트 요약본과 겹친다는 이유로 뺐지만, 하네스 프롬프트가 없는 `kiro_default`·Crew 세션에는 ponytail 이 전혀 닿지 않았다. 이제 IDE 와 같은 core 세트(minimal-core + ponytail)를 `~/.kiro/steering` 에 설치한다. 하네스 세션에서 겹치는 양은 1.7k자다. 협업 규약(AGENTS.md, 8.3k자)은 계속 오케스트레이터 프롬프트에만 둔다.
- **`aws-ecs` MCP 를 AWS 호스티드 Amazon ECS MCP Server(preview)로.** 로컬 `mcp-proxy-for-aws@2.0.1` 이 SigV4 로 서명해 `https://ecs-mcp.${AWS_REGION}.api.aws/mcp` 에 붙고, `--read-only` 로 readOnlyHint 가 true 가 아닌 도구를 뺀다. 셸에 `AWS_REGION` 이 있어야 하고, 호출자에게 `ecs-mcp:UseMcp`·`ecs-mcp:InvokeReadOnlyTools` 권한이 필요하다. Kiro CLI 가 MCP `args` 의 `${AWS_REGION}` 도 치환하는 것을 probe 로 확인했고, 자격 증명이 없는 이 머신에서는 프록시가 서명 단계("No AWS credentials available")까지 가는 것만 확인했다. `--read-only` 가 빠지면 `test/mcp-proxy.test.js` 가 실패한다.
- **IDE devops.** MCP 는 워크스페이스 `.kiro/settings/mcp.json`(프록시 포함)을 `includeMcpJson` 으로 쓰고 tools 에 서버 선택자를 넣었다. 본문의 "허용·차단 명령" 목록(강제력이 없던 설명)을 frontmatter 권한 안내로 바꾸고, Terraform 을 `plan -out` → 승인 → `apply tfplan` 으로, 한국어 응답 지시를 CLI 판과 맞췄다.
- **IDE 에서도 맞도록 스킬 3종.** humanize-korean 은 SKILL_ROOT 를 워크스페이스(IDE 설치) → 전역(CLI 설치) 순으로 찾는다. agentic-loops 는 `/goal` 이 CLI 전용임을, 서브에이전트 리뷰 루프·DAG 는 IDE 에서도 된다는 것을 적었다. fable-mode 에 IDE 의 모델 드롭다운·Effort 슬라이더와 판정 1콜 방법을 더했다.
- **mcpydoc MCP** 를 `python -m mcpydoc`(전역 pip 설치 전제) 에서 `uvx mcpydoc` 로 — 하네스 규칙상 Python 은 uv. 기동 확인(도구 4개).

### Security

- **에이전트 권한 규칙 점검 (Kiro CLI 3.12 V3 실측 기준).** 헤드리스 probe 로 확인한 V3 동작: `;`·`&&`·`|` 로 이은 명령은 나눠서 각각 평가하고, deny > ask > allow 이며, 서브에이전트 규칙에 없는 호출은 부모(kiro-cli) 정책을 따른다. 그리고 `env`·`xargs`·`timeout`·`nice`·`time`·`bash -c`·`sh -c` 로 감싼 명령은 래퍼 이름으로만 매칭돼 안쪽 명령의 deny 를 피한다.
  - 오케스트레이터 allow 에서 래퍼·원격 실행(`env`·`xargs`·`timeout`·`time`·`watch`·`ssh`·`scp`·`rsync`)을 뺐다. 이 허용이 devops 등 서브에이전트로 흘러가 `env aws ... terminate-instances` 같은 명령이 묻지 않고 실행될 수 있었다. `find -delete`/`-exec`, `yq -i`, `terraform providers lock|mirror`, `git diff --output` 은 ask 다(전 세션 적용).
  - devops: 래퍼·인터프리터·원격 실행·파일 변경 명령을 devops 안에서 묻고(git 읽기만 예외), `aws * get-*` 류가 인자 문자열(`--stream-name get-events`)에도 맞는 문제로 변경 동사(pause/resize/merge/transact/rollback …)를 ask 에 더했다. 자격 증명·비밀을 내주는 조회(`ecr get-authorization-token`, `eks get-token`, `kubectl get secret`, `kubectl config view --raw`, `terraform output` 등)도 ask. 접두 고정 deny 를 `terraform -chdir=x apply -auto-approve`, `kubectl -n x delete ns` 같은 변형까지 넓혔다. 프롬프트가 쓰라는 읽기 명령(`aws --version`, `docker buildx imagetools inspect`, `kubectl version` 등)을 허용에 더했다.
  - peer-reviewer: `claude *`·`codex exec*` 전체 허용을 `claude -p --permission-mode plan*`·`codex exec --sandbox read-only*` 로 좁히고 쓰기 가능 모드(`acceptEdits`·`auto`·`dontAsk`·`workspace-write`)는 deny.
  - 읽기 전용 역할(architect·code-reviewer·deep-researcher·security-reviewer)의 `curl`(`-o` 로 파일 쓰기)·`env`(비밀 출력), translator-docs 의 `pandoc -o` 는 ask.
  - refactor-cleaner·빌드 리졸버 7종: 미커밋 변경 폐기(`git restore`·`git stash`), 의존성 제거·게시(`npm uninstall`·`uv remove`·`cargo remove` …), 컨테이너 실행은 ask. `pip` 는 허용에서 빼고 ask(하네스 규칙: Python 은 uv).

### Fixed

- **devops MCP 서버.** `aws-ecs`(로컬 `awslabs-ecs-mcp-server`)가 기동하자마자 죽고 있었다 — 의존하는 `fastmcp` 4.x 에 `add_tool_transformation` 이 없다(0.1.34·0.1.40 모두 실측). 상위가 로컬 서버를 legacy 로 두고 호스티드를 권하므로 AWS 호스티드 서버로 옮겼다(아래 Changed). 나머지 핀은 최신 stable 로 올렸다(terraform-mcp-server 1.4.1, aws-documentation 1.2.8, cloudwatch 0.3.2, aws-pricing 1.1.3, billing-cost-management 0.0.49) — 모두 initialize → tools/list 실측.
- **devops 프롬프트(CLI·IDE).** 승인 주체를 "main agent" 에서 사용자로, Terraform 은 `plan -out=tfplan` → 승인 → `apply tfplan`(`-auto-approve` 는 deny 라 승인 뒤 적용 경로가 없었다), EKS 버전은 `describe-cluster-versions`, 이미지 digest 는 `buildx imagetools inspect`. IDE 판의 `aws *-describe-*` 오타도 고쳤다.
- **에이전트 프롬프트.** go-build-resolver 의 모듈 진단 명령(`go mod verify|why|graph`, `go list`, `go env`)과 java-build-resolver 의 `./mvnw`, e2e-runner 의 `npx playwright test` 가 허용에 없어 매번 묻던 것. pytorch·build-error-resolver 의 `python -c`·`pip list` → `uv run python`·`uv pip list`. `go get package@v1.2.3` 예시 → `@latest`.
- **AWS 스킬 2차 감사(deep-researcher 2건, 공식 문서 대조).** aws-bedrock: geo 접두사(`apac.*` 없음), bare in-Region ID(eu-west-2·ap-northeast-2), Sonnet 5.5 도 forced `toolChoice` 거부, `requestMetadata` 는 CloudTrail 이 아니라 호출 로그, profile ID 는 자동 승격되지 않는다. aws-cloud: App Runner 신규 고객 종료 → ECS Express Mode, Performance Insights EOL(2026-07-31) → CloudWatch Database Insights, Aurora Serverless v1 지원 종료. aws-finops: Cost Explorer 히스토리 최대 38개월. dynamodb-guideline: 없는 예외 `ResourceInExistsException`, LSI 예제의 빠진 `AttributeDefinitions`, 저수준 client 에 원시값, 순차 PK 가 핫 파티션이라는 오해, SDK 위에 겹친 재시도, TTL "48시간". aws-sdk-patterns: EKS Pod Identity 는 container credential provider, JS v3 `maxAttempts` 는 전체 시도 수, GitHub OIDC 는 환경변수로 넘어온다. aws-lakehouse: S3 Tables 분석 통합(`glue create-catalog`, IAM 기본)·`AmazonS3TablesFullAccess` 남용·Iceberg V3 지원 엔진 범위.

- **스킬 감사 — Claude 하네스 v0.30.4~v0.31.3(#115·#117·#119·#121·#123) 동기화.** 공유 스킬 35종 60개 파일을 3-way 병합(기준 57af916)으로 받았다. 예: mongodb 이체 예제가 잔액 부족에도 입금하던 것, PyMongo Async `watch()`·`to_list()`, clickhouse 리텐션·퍼널 쿼리, duckdb `CREATE SECRET`·`to_arrow_reader`, aws-bedrock `cachePoint` 별도 블록·inference profile ID·tool loop 한 번에 응답, httpx `ASGITransport`·pytest-asyncio 1.x, FastAPI PyJWT·pwdlib·`datetime.now(UTC)`, pandas 3 Copy-on-Write, Vite 8(Rolldown·Oxc), Prisma 7, Playwright `waitForResponse` 순서, frontend-slides 내보내기 서버 127.0.0.1 바인딩. Claude 판이 Kiro 에 없는 스킬·에이전트(post-writer, newsletter-voice, brand-voice, quality-gate, mle-reviewer, performance-optimizer, remotion-video-creation 등)를 가리키는 곳은 Kiro 판을 두거나 그 참조만 뺐다. deep-research 의 MCP 설정 경로는 Kiro 의 `mcp-proxy/config.json` 이다.
- **스킬 감사 — Kiro 전용 스킬 16종.** 같은 기준(틀린 예제 코드, 현재인 척하는 낡은 사실, 예제의 보안 문제, 없는 대상 참조, 자기모순)으로 점검해 15종의 결함을 고쳤다(humanize-writing 은 결함 없음).
  - 실행되지 않던 예제: mcp-builder 의 `FastMCP`(mcp 2.0 에서 `MCPServer` 로 바뀌고 옛 경로 제거 — 2.4.0 실측)와 TS `server.tool()`(SDK v2 `registerTool`), pptx-generation 의 "Title Only" 레이아웃 `placeholders[1]`(KeyError), xlsx-generation 의 `Workbook(path, constant_memory=True)`(TypeError — 옵션은 dict), docx-generation 의 python-docx 에 없는 `WidthType.DXA`.
  - 틀린 설명: terraform-deployment·infra-version-currency 가 `~> X.Y` 를 "patch 만 허용"이라 했다(minor 도 오른다), aws-sdk-patterns 의 boto3 기본 재시도(legacy → standard)·자격 증명 탐색 순서, `docker manifest inspect` 의 `.config.digest`(manifest digest 가 아니다), MSK 버전 조회에 DEPRECATED 포함, EKS 버전을 add-on API 로 추정(`describe-cluster-versions` 가 있다).
  - 낡은 사실: Kinesis Data Firehose → Amazon Data Firehose, Iceberg JAR 1.6.1 → 1.12.0(V3 deletion vector 는 1.8+), S3 Tables catalog 0.1.4 → 0.1.8, OpenSearch Ingestion 소스 목록.
  - 보안: pdf-generation 의 WeasyPrint 가 사용자 입력 HTML 을 기본 fetcher 로 렌더링(로컬 파일 유출·SSRF) — autoescape 와 `url_fetcher` 제한 안내.
  - 없는 대상·자기모순: `web-artifacts`·`@aws-core` 참조, agentic-loops 의 "AGENTS.md steering"(v5.0.0 부터 설치하지 않는다), production-audit 출력 예시가 자기 69점 상한 규칙과 모순, gitignore-generator 의 `!.kiro/` 예외(부모를 제외하면 하위를 되살릴 수 없다 → `.kiro/*`).

### Removed

- **`aws-iam` MCP 서버.** `awslabs.iam-mcp-server` 는 상위에서 deprecated 됐고 기본 비활성이었다. IAM 조회는 `aws` CLI 로 한다(devops 에서 `aws iam get-*`/`list-*` 는 사전 승인, 변경은 ask). README 의 cloud 워크로드 목록 등 문서에서도 뺐다.

## 2026-12-18 — v5.0.3

### Fixed

- **플러그인 브리지 캐시가 처음 받은 판에 고정돼 있던 것.** 캐시는 `git clone --depth 1` 로 받는데 갱신은 `git pull --ff-only` 였다. 얕은 복제는 이전 커밋과 새 커밋의 공통 조상을 갖지 않아 fast-forward 가 항상 실패했고, 브리지는 "pull 실패, 캐시본 사용" 경고만 내고 옛 판으로 설치했다(실측: superpowers 2026-10-21, obsidian 2026-09-15 에 고정). 이제 `fetch --depth 1` 뒤 받아 온 커밋으로 `checkout --force` 하고 추적 밖 파일을 정리한다. 캐시는 하네스 소유의 읽기 전용 사본이라 잃을 것이 없다. fetch 가 실패하면(오프라인 등) 이전처럼 캐시본으로 계속한다.

## 2026-12-18 — v5.0.2

### Fixed

- **플러그인 브리지의 obsidian 설치가 최신 상위에서 실패하던 것.** kepano/obsidian-skills 가 2026-12 에 스킬을 `skills/` 에서 `plugins/obsidian/skills/` 로 옮겨, `--apply` 가 캐시를 pull 한 뒤 "스킬 경로 없음"으로 끝났다. 카탈로그 `skillsPath` 를 새 경로로 바꿨고, 새로 생긴 `obsidian-headless`(Sync·Publish CLI `ob`) 의존 안내를 더했다(새 경로로 7종 설치 확인). 캐시가 이전 판이면 dry-run 은 오류 대신 "pull 후 처리" 경고를 낸다.
- **카탈로그·`plugins/README.md` 의 ponytail 설명.** "CLI 글로벌 설치가 `~/.kiro/steering/ponytail.md` 를 넣는다"고 적혀 있었지만 v5.0.0 부터 CLI 는 steering 으로 넣지 않는다(모든 에이전트 프롬프트 주입과 중복). 실제 경로(프롬프트 주입 + IDE steering)로 고치고, 같은 주장이 다시 들어오면 실패하는 테스트를 더했다.

## 2026-12-18 — v5.0.1

### Fixed

- **`obsidian-plugin-develop` 를 Claude 하네스 v0.30.0(#105)과 맞췄다.** 빈 프로젝트에 예제를 넣어 tsc·`eslint-plugin-obsidianmd` 로 재현한 예제 버그 3건 — 이미지 붙여넣기에서 `editor-paste` 가 빈 문자열로 선택을 지우고 `preventDefault` 하던 것(텍스트가 없으면 통과), `Widen` 이 함수형 메시지(복수형·보간)를 `{}` 로 바꿔 호출이 안 되던 것(TS2349), vault `create` 핸들러의 첨부 손상(v5.0.0 에서 먼저 고친 것을 상위 문구로 통일). 기준도 린터 0.6.0(`no-await-chainable` 등)·타입 1.16.0(`instanceOf()` deprecated, `trashFile` boolean, `createNewNote`)·TS6(`baseUrl`·`moduleResolution: node` 오류)로 올렸다. 스킬 이름(`obsidian-plugin-develop`)만 Kiro 판 그대로다.
- **교차 리뷰(`cross-review.sh`·`peer-reviewer`)가 Claude Code 를 읽기 전용으로 부른다.** `claude -p` 가 사용자 기본 모드(실측 환경은 `auto`)를 물려받아, 리뷰 대상 diff 안의 프롬프트 인젝션이 파일 수정·명령 실행으로 이어질 수 있었다(실측: `auto` 는 요청받은 파일을 만들었고 `--permission-mode plan` 은 거부하면서 파일 읽기는 그대로 했다). 둘 다 `--permission-mode plan` 으로 부르고, `peer-reviewer` 의 `codex exec` 는 사용자 Codex 설정과 무관하게 `--sandbox read-only` 를 붙인다.
- **`cross-review.sh` 가 Claude 에게 신규 파일을 넘기지 않던 것.** Claude 입력이 `git diff HEAD` 뿐이라 untracked 파일은 내용을 전혀 받지 못했다(Codex 는 워크트리를 직접 읽어 잡았다). 이제 `git diff --no-index` 로 신규 파일도 넣고, `--base` 모드는 staged 변경까지 넣는다(`git diff` → `git diff HEAD`).
- **`cross-review.sh` 출력에 Codex 리뷰가 두 번 찍히던 것.** `codex review` 는 최종 리뷰를 stdout 에, 실행 명령·출력과 리뷰 사본을 담은 진행 로그를 stderr 에 낸다(실측 347줄). 이제 진행 로그는 실패할 때만 끝 5줄을 보여 준다(실측 출력 217줄 → 55줄, 리뷰 내용은 같다).
- **`peer-reviewer` 가 Codex 리뷰를 임시 프롬프트 파일보다 먼저 돌린다.** 프롬프트 파일(`.kiro/tmp/peer-prompt.md`)을 먼저 쓰면 `.kiro/` 를 무시하지 않는 프로젝트에서 `codex review --uncommitted` 가 그 파일을 리뷰 대상 변경으로 읽었다. 지울 도구가 없는데(`rm` 거부) "임시 파일을 지운다"고 하던 단계도 "다음 실행이 덮어쓴다"로 바로잡았다.

## 2026-12-18 — v5.0.0

Kiro CLI 3.12.0 과 2026-12 모델 라인업(Fable 5.2·GPT-6.2 Astra·GPT-6 Luna·Amazon Ergo)에 맞춘 정리. 정책 변경은 V3 headless 실측(`scripts/eval-models.js`, 약 200회)에 근거한다.

### Changed

- **effort 기본값을 `max` 에서 `high` 로 (BREAKING — 설치 시 출력되는 `chat.modelDefaults` 가 바뀐다).** deep-reasoning·balanced `high`, cost-optimized `medium`. 실측에서 `max` 는 `high` 와 같은 결과에 크레딧 5~17배·시간 7~22배를 썼다 — 코드 리뷰 Sonnet 5.5 `high` 0.67 크레딧/19초 vs `max` 8.65/370초(심은 결함 5/5 동일), Opus 5.5 `high` 1.31/34초 vs `max` 7.39/244초, 추론형 리뷰 Sonnet 5.5 `high` 0.81/25초 vs `max` 13.75/545초(6/6 동일), 테스트 수리 Sonnet 5.5 `medium` 0.61/14초 vs `max` 16.6/741초(숨은 테스트 9/9 동일). 5.5 공식 지침도 xhigh·max 는 측정된 이득이 있을 때만 쓰라고 한다. 더 깊은 추론은 세션에서 `/effort xhigh` → `max` 로 올린다.
- **에스컬레이션을 "안 → 위 → 옆" 3단으로.** Opus 5.5 는 *핀하는* 천장이다. effort 다음은 관리자가 승인한 Enterprise 프로필에서만 Fable 5.2 세션(6x, 핀 금지), 그다음은 다른 패밀리 — Kiro 안의 다른 패밀리 세션(Claude ↔ GPT, 하네스 맥락 유지) 또는 `peer-reviewer`(Codex·Claude Code). 오케스트레이터 프롬프트·`AGENTS.md`·설치 안내·문서에 반영.
- **오케스트레이터 프롬프트를 V3 실측에 맞게 다시 썼다.** 커스텀 오케스트레이터에는 내장 서브에이전트(`general-task-execution`·`introspect`·`validation`)가 노출되지 않는다 — `kiro_default` 에만 보인다. 그런데 프롬프트는 "내장 context-gathering·general-purpose 서브에이전트를 먼저 쓰라"고 했고, 파이프라인 4종이 그 단계로 시작했다. 탐색은 세션(1M 컨텍스트)에서 하고, 범위가 정해진 리서치·설계 질문만 위임하도록 바꿨다. 서브에이전트는 세션 모델과 무관하게 자기 핀 모델로 돈다는 사실도 적었다.
- **IDE 티어가 스킬을 `.kiro/skills/<name>/` 에 디렉터리째 설치한다 (BREAKING).** 예전에는 `SKILL.md` 만 `steering/<name>.md`(manual)로 바꿔 넣어, v4.0.0 에서 500줄 이하로 분할한 스킬 21종의 참고 파일(예: `python-testing/fixtures.md`) 링크가 깨졌다. Kiro IDE 도 Agent Skills 를 네이티브로 읽으므로(progressive, `/스킬명`) CLI 와 같은 방식으로 통일했다.
- **CLI 글로벌 설치가 `chat.defaultModel` 을 오케스트레이터 모델(`claude-opus-5.5`)로 맞춘다.** 핀이 없는 에이전트(`kiro_default`·Crew·내장 서브에이전트)는 이 값을 쓰는데, 설정이 없으면 서비스 기본값인 이전 세대 `claude-opus-4.8` 이 잡힌다. `--provider=openai` 는 `gpt-5.6-sol`.
- **Claude Code 하네스 동기화(2026-11-03 이후분).** 공통 스킬 3-way 병합 — `claude-api`·`aws-bedrock`·`cost-aware-llm-pipeline`(Fable 5.2 ID·가격·breaking change), `readme-rule`(상단 구성), `rust-patterns`(AI 생성 Rust 설계 점검), `obsidian-plugin-develop`(2026-11 공식 문서·리뷰 린터 기준 + `review-rules.md`), `drawio-diagram`(트리거를 .drawio 로 좁힘), `mle-workflow`, `frontend-patterns`, `prisma-patterns`, `redis-patterns`, `python-data-analysis`, `python-patterns`, `vite-patterns`, `dashboard-builder`. 에이전트 — `rust-reviewer` 에 "컴파일러가 통과시키는 설계" 절과 `cargo tree --duplicates`, `e2e-runner` 에 페이지 확인 경로(ego-browser → Orca 임베디드 브라우저 → Playwright), `security-reviewer` 가 `security-audit` 를 참조. 규칙 — 의존성은 항상 최신 stable(조회해서, pre-release 제외), Python 은 어떤 프로젝트든 uv(`minimal-core` 상시 규칙 + `rules/python`).
- **플러그인 카탈로그.** superpowers 의 `test-driven-development`·`verification-before-completion` 을 상위 판 SSOT 로 받는다(하네스 사본 제거). 새 `external-cli` 항목 — easy-rdbms(Agent Plugins `plugin.json` 이라 `kiro-cli powers install` 로 Power 설치), security-audit·archify·aws-architecture-diagram·emil(`npx skills add … -a kiro-cli -g`, 1.11 은 `~/.kiro/skills/` 로 복사 — 실측). `native` 항목 — swift-lsp, humanize-korean(상위 루트 `plugin.json` 은 Copilot 용).
- `model-policy.js` 주석·`AGENTS.md`·문서의 낡은 서술 정정: Haiku 5.5 는 2026-11-04 GA, "Kiro 는 GPT-6.x 를 서빙하지 않는다" → Enterprise 제한 공개, Fable 5.1 → 5.2.
- 테스트 범위를 `node --test test/*.test.js` 로 한정 — `evals/` 픽스처의 의도적 실패 테스트가 섞이지 않게. 디렉터리 인자(`test/`)는 Node 24 에서 모듈로 해석돼 실패하므로 파일 글롭을 쓴다(npm 이 셸로 펼친다 — Node 24·26 에서 확인).
- **CLI 티어가 `AGENTS.md`·`ponytail.md` 를 steering 으로 설치하지 않는다.** 커스텀 에이전트는 `~/.kiro/steering` 을 기본 리소스로 상속하는데, ponytail 요약은 모든 에이전트 프롬프트에, 협업 규약은 오케스트레이터 프롬프트에 이미 있어 세션마다 두 번 실렸다(두 파일 6.4k자 — 서브에이전트도 매번). CLI 글로벌 steering 은 `minimal-core.md` 하나다. 재설치 시 기존 두 파일은 매니페스트 정리로 지워진다. 하네스 프롬프트가 없는 `kiro_default`·Crew 세션은 이제 minimal-core 만 받는다. `agents/AGENTS.md` 는 저장소 문서로 남는다.
- **humanize-korean 을 상위 im-not-ai v2.5.4 정합으로.** 이식판이 v2.3.2 이후의 어휘 레이어(v2.4)·어휘 사전 1.5(197항목)·서법 우선 순서(v2.5.2)·짧은 글 변경률 예외(v2.5.3)를 따라가지 못했다. `references/` 를 v2.5.4 와 바이트 동일하게 다시 복사하고(86패턴, `lexicon.json`·`roles/`·`taxonomy-candidates.md` 추가), 런타임 스크립트 10종(`scripts/` — 정량 shim·서법·쉼표·어휘 복원·변경률 게이트·청크 재조립, 표준 라이브러리만)과 `LICENSE`(MIT) 를 함께 넣었다. SKILL.md 는 원저자의 Codex 판처럼 메인 세션이 역할 파일을 순서대로 수행하는 light·standard·heavy 경로로 다시 썼고, 스크립트는 `uv run --no-project` 로 부른다(uv 가 없으면 규칙만으로 진행하고 그렇다고 알린다). 상위 main 의 v2.5.4 이후 수정(#237 연결어미 쉼표)은 릴리스 전이라 넣지 않았다.

### Added

- **`scripts/eval-models.js` + `evals/models/`** — Kiro CLI 에서 모델을 하네스 역할별 과제로 실측한다(유료, `npm test` 밖). 스위트: effort 수용·적용, 플랫폼 관찰, 코드 리뷰(쉬운 판·추론형 판), 테스트 수리(숨은 테스트), 번역 구조 보존, 오케스트레이터 사실 질의. 적용된 모델·effort 는 `session.json`, 크레딧은 stream-json 에서 읽고, effort 가 적용되지 않았거나 확인할 수 없는 실행(실측 약 17%)과 rate limit 실패는 평균에서 뺀다. 엔진은 `--agent-engine v3` 로 고정한다(설정이 없으면 `--no-interactive` 는 V2). 채점은 파일 내용 해시로 무수정을 보고(미추적 파일 수정 포함, `__pycache__` 제외), 테스트 수리에서 `test/`·`package.json` 을 건드린 실행은 0점이다. 문서: `docs/*/eval-harness.md`.
- **`fable-mode` 스킬(core)** — Claude 하네스 판의 Kiro 이식. Fable 5.2 를 에이전트에 핀하지 않고 세션·`--model` 로만 쓰는 방법, 단독·오케스트레이션·최종 판정 1콜, 공식 Fable 5.2 운영 규칙, Kiro 실측(쓸 수 없는 핀은 `runError`, `--model` 이 에이전트 핀을 이김, 서브에이전트는 자기 핀).
- **`SESSION_ONLY_MODELS`**(`model-policy.js`) — Fable 5.2/5.1, GPT-6.2 Astra, GPT-6 Luna, Amazon Ergo. 정책 식별자와 모든 에이전트 소스(CLI·IDE)가 이 모델을 핀하지 않는지 테스트가 확인한다.
- **은퇴 스킬 정리(`retireSkills`)** — 설치기가 이번에 걷어 낸 스킬을 설치 루트에서도 `.harness-retired-<시각>/skills/` 로 옮긴다(지우지 않는다). 파일 맨 앞 frontmatter 에 `workloads:` 가 있고 origin 이 `harness`·`community` 이며 심볼릭 링크가 아닌 것만 — 사용자 스킬(`origin: custom`)·브리지(`origin: plugin:`)·외부 설치본은 둔다. 은퇴 이름의 경로는 매니페스트에 남아 있어도 `cleanManaged` 가 지우지 않는다(외부 CLI 로 다시 깐 archify 같은 경우). 다른 볼륨 등으로 옮기지 못하면 경고하고 설치를 계속한다. 매니페스트 이전 설치본의 고아 스킬이 카탈로그에 계속 뜨던 문제(실측: `~/.kiro/skills` 102개 중 73개가 매니페스트 밖).
- `--target` 설치는 `kiro-cli` 설정을 바꾸는 postInstall 명령(`agent set-default`·`settings chat.defaultModel`)을 실행하지 않고 보여만 준다 — 테스트·미리보기가 사용자 전역 설정을 건드리지 않게.

### Fixed

- **워크스페이스 설치의 글로벌 상속을 스킬 패키지 단위로.** 상속 판정이 파일 단위라, 글로벌 설치본과 `SKILL.md` 만 다르면 내용이 같은 참고 파일(예: `python-testing/fixtures.md`)이 "상속"으로 빠져 워크스페이스 스킬의 상대 링크가 깨졌다. CLI 워크스페이스 스코프는 이전부터, IDE 는 이번 디렉터리 설치부터 해당했다. 이제 패키지의 파일이 모두 같을 때만 상속한다.

### Removed

- **스킬 72종 (BREAKING).** Claude 하네스 #91 과 같은 기준으로: 옛 모델 한계가 전제(markdown-writing·iterative-retrieval·strategic-compact·context-budget), 상시 규칙·Kiro 기능과 중복(coding-standards·git-workflow·cost-tracking·search-first·blueprint·tdd-workflow·verification-loop), 5.5 모델이 아는 일반론(ai-first-engineering·api-design·backend-patterns·hexagonal-architecture·bun-runtime·nextjs-turbopack·nuxt4-patterns·regex-vs-llm-structured-text·content-hash-cache-pattern·terminal-ops·agent-eval·agent-harness-construction·agentic-engineering·eval-harness, 그리고 하네스 관례를 담지 않은 언어·프레임워크 스킬 33종 — django·laravel·springboot·kotlin·golang·cpp·perl·swift·android·compose·flutter·jpa·java), 흡수(security-review → 외부 security-audit, archify → 외부 skills CLI), 개발 하네스와 무관한 비즈니스 스킬(물류·제조·에너지·통관 8종, investor-materials·investor-outreach·market-research), Claude Code 커맨드·옛 모델을 전제한 prompt-optimizer. 135 → 64(fable-mode 포함). 언어 워크로드는 rules·리뷰어·build-resolver 로 계속 동작한다.
- **`domain` 워크로드와 카테고리** — 자산이 남지 않았다.
- **설치 경로에서 쓰이지 않던 매니페스트·베이스라인 검증 계열** — `manifests/`(install-modules·install-profiles·hooks), `scripts/validate-baseline.js`, `scripts/lib/baseline-check.js`, 관련 테스트 10개. 설치기는 이 파일을 읽지 않았고, 검증기는 설치기가 v2 에서 제거한 훅을 PASS 처리하고 있었다. AGENTS.md 모순 검사(정규식 2개)만 `test/prompt-steering-content.test.js` 로 옮겼다.
- **`steering/` 디렉터리** — 2026-05 이후 어떤 설치 경로도 참조하지 않았다.
- `test/capability-doc-alignment.test.js` — 문서에 낡은 문구(Opus 4.8 행, 2026-07-11, 존재하지 않는 서브에이전트명)를 강제했다. en/kr 대칭은 `capability-doc-parity` 가 지킨다.

## 2026-11-03 — v4.1.0

### Changed

- **`--provider=mixed` 를 "Claude 작성 + GPT-5.6 리뷰"로 재정의.** 이전에는 오케스트레이터만 Opus 5.5 이고 나머지 전 역할이 티어와 무관하게 `gpt-5.6-sol`(4.4x)이었다. 이제 산출물을 만드는 역할(오케스트레이션·설계·리서치·인프라·코딩·작성·번역)은 기본 설치와 같은 Claude 티어를 쓰고, 리뷰·판정 역할 13종(`REVIEW_ROLES`)만 같은 티어의 GPT-5.6 을 쓴다. security-reviewer·tech-fidelity-auditor·doc-clarity-reviewer 는 `gpt-5.6-sol`, code-reviewer·database-reviewer·언어별 리뷰어 8종은 `gpt-5.6-terra` 다. 작성자와 다른 패밀리가 리뷰해야 blind spot 상관이 끊기고, Kiro 안의 GPT 리뷰어는 외부 CLI 와 달리 steering·skills·MCP 를 그대로 받는다. `peer-reviewer`(외부 의견 조율자, GPT 쪽은 Codex 담당)와 `doc-quality-detector`(작성 전 입력 문서 스캔)는 Claude 에 남는다. 필요 없어진 `kiro-cli` 오버라이드는 지웠다. 기본 설치 대비 비용은 balanced 리뷰어 1.3x → 2.2x, Opus 티어 판정 역할 2.0x → 4.4x 이고 나머지 역할은 그대로다. Fable 5.1 은 계정 모델 목록에 없어(Enterprise 전용) 이번에도 핀하지 않았다.
- **`cross-review.sh` 의 mixed 전용 분기 제거.** 변경을 쓰는 쪽이 Claude 이므로 mixed 는 anthropic 과 같은 순서(Codex 먼저, Claude Code 는 same-family 보강)를 탄다.

### Added

- **mixed + 비-kiro 리뷰 백엔드 안내.** 네이티브 `*-reviewer` 는 `--review-backend kiro` 에서만 설치되므로, mixed 를 `claude`/`cross` 백엔드로 설치하면 GPT 리뷰어가 깔리지 않는다는 NOTE 를 출력한다.
- **`REVIEW_ROLES` 드리프트 가드 테스트.** `agents/cli/` 의 `*-reviewer`/`*-auditor`(peer-reviewer 제외)가 목록에서 빠지면 실패한다. 새 언어 리뷰어가 mixed 에서 조용히 Claude 로 남는 것을 막는다.

## 2026-11-03 — v4.0.0

### Changed

- **CLI 티어를 Kiro CLI V3 전용으로 전환 (BREAKING).** 33개 CLI 에이전트를 V3 네이티브 스키마로 변환했다 — 태그 기반 `tools`(`read`/`write`/`shell`/`web`) + 능력 기반 `permissions`(V2 정규식 규칙을 `kiro-cli agent upgrade` 로 glob 변환한 결과를 검토해 채택). `allowedTools`·`toolsSettings`·`toolAliases`·`useLegacyMcpJson`·`$schema` 를 제거하고(V3 는 이 필드에 의존하는 프로필을 건너뛴다), V3 에 없는 도구 `use_aws`·`thinking`·`todo_list`·`report_issue` 를 뺐다. 게이트 훅 2종은 항상 독립 `~/.kiro/hooks/*.json`(v1, `PreToolUse`, matcher `write`/`shell`)으로 설치되며, 글로벌 훅이라 모든 에이전트·서브에이전트 세션에 적용된다. `--cli-version 2` 는 지원 종료 안내와 함께 거부한다(마지막 2.x 포맷 하네스: `6d85d08`, v3.4.0). `kiro-cli agent validate` 33/33 통과, `kiro-cli agent upgrade --dry-run` 이 전부 `v3-only` 로 분류, V3 세션에서 변환된 오케스트레이터 로드 실측.
- **오케스트레이터 V3 권한 재설계.** V3 는 서브에이전트 도구 호출을 부모 세션 권한으로도 검사하므로, 위임 흐름에 필요한 읽기 전용 허용(웹 리서치, devops 읽기 MCP 5종, `codex review --uncommitted`/`--base`, 고정 경로의 `cross-review.sh`)을 오케스트레이터 `permissions` 에 모았다. 서브에이전트 무확인 시작은 write 도구가 없는 역할(+ `peer-reviewer`·`translator-docs`)로 한정했다. 변환기가 만든 무조건 `subagent` allow 와, `terraform *`·`aws *`·`kubectl *`·`docker *`·`helm *` 전체 허용을 제거하고 devops 와 같은 읽기 전용 하위 명령만 남겼다 — 뮤테이션은 사용자 확인을 거친다. 임의 프롬프트·플래그를 받는 `claude`/`codex exec` 직접 호출도 묻는다.
- **셸 규칙 보강 (교차·보안 리뷰 반영).** 셸 glob 의 `*` 는 공백을 넘어 명령 전체에 맞으므로 `aws * get-*` 같은 허용이 인자에 `get-` 을 끼운 뮤테이션까지 통과시킨다. `aws` 조회를 허용하는 에이전트 6종에 `ask` 규칙(ask 는 allow 보다 강하다)을 붙였다: AWS 뮤테이션 동사(`create-`·`delete-`·`terminate-` 등 47종), `aws s3 cp/mv/rm/sync/rb/mb`, 시크릿 조회(`secretsmanager get-secret-value`·`ssm get-parameter*`·`ecr get-login-password` 등). 오케스트레이터와 refactor-cleaner 는 `write` 게이트 훅을 거치지 않는 `sed -i`·`tee` 도 묻는다. force push·`reset --hard`·`clean -f`·`branch -D` 는 `git -C`·뒤에 붙인 플래그·`+refspec` 형태까지 deny 하고, 옵션 축약·순서 변경(`git reset --ha*`, `git clean *-*f*`)도 막는다 — 교차 리뷰에서 `git reset --har HEAD` 가 실제 hard reset 을 실행한 것을 실측했다. 외부 CLI 의 권한 우회 플래그(`--dangerously-*`·`bypassPermissions`·`codex -c`/`--config`/`--enable`·`--full-auto`)도 deny 한다. 쓰기 가능 워크스페이스 에이전트 15종의 무범위 `fs_write` allow 는 `./**` 로 한정했다. 경로 무관 `*/gradlew` 를 `./gradlew` 로 고정하고, 변환기가 잘라 먹은 패턴(`npm tes`·`npx kni` 등 10개)을 지웠다. 복합 명령(`cd sub && npm test`)마다 묻게 하던 `cd` 는 네비게이션 전용이라 모든 셸 에이전트 allow 에 추가했다. headless 실측: deny(`git reset --har`)·ask(`aws * change-*`)는 user 범위 `shell: ["*"]` allow 도 덮고(deny>ask>allow), `cd` 는 실행된다.
- **모델 정책을 Claude 5.5 패밀리로 갱신.** deep-reasoning `claude-opus-5.5` / balanced `claude-sonnet-5.5` / cost-optimized `claude-haiku-5.5`(Kiro Experimental). 64개 에이전트 파일에 라인 보존 적용. `tech-fidelity-auditor`·`doc-clarity-reviewer` 는 개방형 판정 단계라 deep-reasoning 으로 올렸다(Claude 하네스와 같은 기준). 세 모델 + effort 조합을 V3 headless 로 실측했다.
- **effort 단일 출처를 역할에서 티어로(`TIER_EFFORT`).** Kiro 는 effort 를 에이전트가 아니라 모델 단위(`chat.modelDefaults`)로만 적용하므로 역할별 예외(`ROLE_EFFORT`)는 적용되지 않는 값이었다. Opus·Sonnet `max`, Haiku 5.5 `medium`(기본값). 5.5 공식 지침상 `low` 는 긴 에이전트 프롬프트에서 검색·검사를 건너뛰므로 어떤 티어도 쓰지 않는다. `chat.modelDefaults` 는 객체 전체를 교체하므로 설치기가 모든 모델을 담은 명령 하나를 출력한다(`modelEffortDefaults`).
- **`--provider=mixed` 오케스트레이터를 Fable → `claude-opus-5.5` 로.** Fable 5.1 은 Enterprise 전용이고 V3 는 미가용 핀을 `chat.defaultModel` 로 폴백하지 않고 요청을 실패시키므로, Fable 핀과 `MIXED_ORCHESTRATOR_FALLBACK` 안내를 제거했다.
- **운영 노트 갱신.** GPT-5.6 은 1M 컨텍스트(272K 초과 요청 2배 요율)로, Haiku 5.5 에이전트에는 100K 토큰 요율 경계(0.06x → 0.3x) 노트를 추가했다(`MODEL_NOTES`).
- **Claude Code 하네스(`my_harness_for_claude_code`)의 갱신 스킬 동기화.** 공통 스킬 62종 중 차이가 있던 52종을 형제 저장소 git 이력 기준 3-way 병합으로 반영했다(Kiro 쪽 변경 보존, frontmatter `workloads`/`origin` 은 Kiro 값 유지). Anthropic 스킬 작성 규칙(2026-10)에 따른 분할 — `python-testing`·`python-patterns`·`frontend-patterns`·`rust-patterns`·`coding-standards`·`api-design`·`backend-patterns`·`git-workflow`·`rust-testing`·`security-review` 가 SKILL.md ≤500줄 + 1단계 참고 파일로 재구성됐다. 위험 작업 스킬(docker·redis·deployment·crosspost·prisma·e2e-testing·aws-finops)의 "Use before …" 트리거 전진 배치, 승인 잠금·롤백 잠금, claude-api/aws-bedrock/cost-aware-llm-pipeline 의 5.5 모델 ID·가격·breaking change, `tech-writer` 참고 룰북 3종(`references/`). Claude 전용 표현(`CLAUDE.md`, `${CLAUDE_SKILL_DIR}`, `Agent`/`Glob` 도구, `superpowers:` 네임스페이스, Kiro 에 없는 스킬 참조)은 Kiro 도구·경로로 바꿨다. 하네스 고유 내용이 커서 형제판이 맞지 않는 `mle-workflow`·`prompt-optimizer` 는 유지.
- **플러그인 브리지 스킬 갱신.** superpowers v7.0.1(신규 `diagnosing-superpowers`, ai-agent 워크로드)과 obsidian-skills(신규 `knap`) 반영 — 설치본 16 → 18종(갱신 전 백업 `~/.kiro/.plugin-backup-*`). Kiro 에 Powers(Agent Plugins)가 생겼지만 대상 상위 리포는 Claude Code 형식(루트 `plugin.json` 없음)이라 브리지 방식을 유지한다는 판단을 카탈로그·문서에 기록했다.
- 상시 steering `minimal-core` 에 두 줄 추가(Claude 하네스에서 이식): 독립 도구 호출은 한 턴에 병렬로, 비밀값은 출력하지 않고 접두어 4자 + 길이까지만. `rules/common/security.md` 에도 같은 규칙.
- `AGENTS.md`·README(en/kr)·docs(en/kr: model-routing, hook-reference, claude-vs-kiro, profile-guide, crew-integration, mcp-reference, skill-catalog)를 V3·5.5 기준으로 갱신.

### Added

- `readme-rule` 스킬(Claude 하네스 이식, core) — README 배지 배너를 실제 쓰는 기술만으로 구성. 스킬 134 → 135.
- `scripts/validate-agents.js` 를 V3 스키마 검증기로 재작성 — V2 전용 필드·도구 이름, capability·effect·preset, shell/web/mcp glob(정규식 흔적 거부), V3 PascalCase 훅 배열, `@server` 선택자의 mcpServers 대응을 검사한다.
- 테스트: V3 네이티브 소스 강제, 오케스트레이터 권한 경계(인프라 뮤테이션 비허용·쓰기 가능 에이전트 무확인 시작 금지·외부 CLI 직접 호출 확인·AWS 뮤테이션 ask), 전 에이전트 패턴 위생(경로 무관 실행 파일·잘린 패턴·무범위 `fs_write` 금지), 미서빙 모델 핀 금지, Haiku 노트, `modelEffortDefaults`, `pre-push-guard` 의 `cwd`/`cd` 판정과 우회 13종, `test/pre-write-guard.test.js`(새 필드·중첩·`oldStr` 제외·필드별 줄 수), `test/validate-agents.test.js`.

### Fixed

- **`pre-push-guard.sh` 가 V3 `execute_bash` 의 `cwd` 인자를 무시하던 문제.** 다른 디렉터리에서 실행되는 `git push` 를 훅 프로세스의 디렉터리 기준으로 판정해 오차단·미차단이 모두 가능했다. 이제 `git -C` > 앞선 `cd <dir>` > `tool_input.cwd` > 훅 디렉터리 순으로 판정한다.
- **`pre-push-guard.sh` 우회 형태 (교차 리뷰 실측).** 공백 분리 토큰과 명령 전체에 건 `--tags`/`-d` 예외 때문에 `git push origin "main"`, `main;echo`, `feat && git push origin main`, `ls -d . && git push origin main`, `--all`/`--mirror`, `-c remote.origin.push=`, `bash -c "…"`, 백틱, `cd $PWD &&`(리터럴 경로로 풀려 레포 밖으로 판정) 등 15개 형태 중 14개가 통과했다. shlex 토큰화 + 하위 명령 분리로 모든 `git … push` 를 검사하고, 예외는 그 push 의 인자 안에서만 보며, 기본 브랜치 삭제·`--all`/`--mirror`/`:`·저장된 `remote.<r>.push`·`push.default=matching` 을 기본 브랜치 푸시로 본다. 런타임 경로(`$VAR`·glob)·없는 디렉터리의 `cd`/`-C` 는 무시한다(fail-closed). 추가로 따옴표 분할(`git pu"sh"`)·리다이렉트 fd(`git 2>/dev/null push`)·plumbing(`git send-pack`)·`git subtree push` 도 잡도록 토크나이저를 보강했다. git 조회 타임아웃 5초 → 2초. 차단 메시지의 우회 안내를 바로잡았다 — 명령 앞에 붙인 `KIRO_ALLOW_MAIN_PUSH=1` 은 훅 프로세스에 전달되지 않으므로 사용자가 그 환경으로 kiro-cli 를 띄워야 한다. IDE `git-pipeline-guard` 예외 문구도 같은 기준으로 맞췄다. 명령 안 브랜치 전환(`git switch main && push`)·서브셸 `cd`·`push.default=upstream`·config 환경변수 주입 등 일부 우회는 glob·파서의 구조적 한계로 남는다 — 게이트를 best-effort advisory 로 문서화하고(스크립트 `ponytail:` 주석·`docs/*/hook-reference.md`), 권위 있는 기본 브랜치 보호는 서버 측 branch protection / ruleset 으로 둔다(3-way 교차 리뷰 합의).
- **`pre-write-guard.sh` 가 `text`·`newStr`·`content` 만 보던 문제.** `code` 도구의 `replacement` 나 중첩 편집 필드의 시크릿이 통과했다. tool_input 의 모든 문자열을 재귀로 훑고(경로·`command`·교체될 `oldStr`/`oldText` 제외 — 시크릿 제거 편집은 막지 않는다), 800줄 기준은 필드 합산이 아니라 필드별 최댓값으로 센다. 시크릿 패턴을 공급자 접두(`ASIA`·`ghp_`·`sk-`·`xox`)·PGP 블록·JSON `"k":"v"` 형태로 넓히고, 키워드 앞 단어경계로 `lexer_token` 류 오탐을 없앴다. 예시 키·픽스처용 우회 `KIRO_ALLOW_SECRET_WRITE=1`(push 가드와 대칭)을 추가했다.
- **`validate-agents.js` 검사 구멍.** 객체가 아닌 규칙·프로필에서 크래시하던 것, 무범위 `shell`·`fs_write`·`subagent`·`all` allow(+ 바로 `*` 인 match)와 빈 `match` 를 통과시키던 것, 규칙 객체의 알 수 없는 키(`exlcude` 오타), 문자열 필드 타입 미검사를 고쳤다. `NON_GLOB` 은 명령·URL 의 리터럴 `^ ( ) [ ] | ?`(예: `git diff HEAD^`, `grep -E a|b`)를 오탐하지 않게 선행 `^`·후행 `$`·`.*`·`**`·백슬래시만 정규식 흔적으로 본다.
- `model-policy.js` 의 `PROVIDER_PROFILES`·`MODEL_NOTES` 를 깊게 얼렸다 — `providerProfile()` 이 공유 객체를 그대로 돌려주므로 호출부의 변경이 이후 설치 전체를 오염시킬 수 있었다.
- `obsidian-plugin-develop` 스킬의 `name` 이 디렉터리명과 달라(`obsidian-plugin-dev`) Agent Skills 규격 위반이던 문제.
- `test/doc-compare.property.test.js` 의 플레이키 속성 — 모든 생성 배열이 비면 빈 문서 쌍이 되어 `missing-counterpart` 가 정상 보고되는데 일치를 기대했다(시드 3000개 중 78개 실패). 빈 입력을 `fc.pre` 로 제외.

### Removed

- `scripts/enrich-agents.js`, `scripts/audit-agents.js` — 미참조 스크립트로, V2 필드(`allowedTools`/`toolsSettings`)를 채우거나 감사했다. 실행하면 V3 에이전트를 2.x 포맷으로 되돌린다.
- `--cli-version 2` 설치 경로와 `cliV3HookOps`/`stripEmbeddedHooks`(→ `cliHookOps`), `MIXED_ORCHESTRATOR_FALLBACK`, `ROLE_EFFORT`.

## 2026-09-02 — v3.4.0

### Changed

- **`humanize-korean` 스킬을 상위 im-not-ai v2.3.2 정합으로 갱신.** 규칙 자산 동기화 — `ai-tell-taxonomy.md`(패턴 40+→**활성 70종**, 59KB→114KB), `quick-rules.md`(내용 앵커·서법 보존·Do-NOT 개정: 발화 표지 있는 직접 인용만 제외), `rewriting-playbook.md`·`scholarship.md`·`baseline.json`·`metrics.py`·`metrics_v2.py` 재복사. 신규 `references/diagnosis-rules.md`(진단 전용 슬림 인덱스, 71패턴 — 상위 v2.3이 taxonomy 전량 로드를 대체한 자산) 추가.
- **이식판 SKILL.md 재작성 (v2.3 행동 규칙 흡수, 인라인 설계 유지)** — 철칙에 내용 앵커·서법 보존·"빼기만 넣지 않기"·프롬프트 인젝션 방어·register 양방향 보존 추가. 입력 저장 시 챗봇 잔재 위생(머리/꼬리/면책 프레임 제거). fast 모드에 light-touch 판정(잘 쓴 글 → 과윤문 방지 + "이미 좋습니다" 조기 종료). deep 진단을 taxonomy 전량(114KB)에서 `diagnosis-rules.md` 슬림 인덱스로 교체(상위 실측: 진단 토큰 35~50%↓, 지목 동등). **8,000자 자동 deep 승급 폐지** — 상위 v2.1~v2.2 실측(1만자 청킹 7콜 610K 토큰 vs 단일 콜 134K, 품질 동등)에 따라 길이는 모드를 바꾸지 않는다. 자체검증 S1 목록 개정(H-1 제외, A-16 번역 맥락 한정, C-11 증가=실패, D-14 발동분 잔존 0). references가 "심링크"라던 부정확한 이식 고지를 "복사·동기화 사본"으로 정정하고, 문서 내 `scripts/*.py` 언급이 원본 저장소 도구임을 명시.
- `manifests/install-modules.json`의 `skills-kiro-native` 모듈에 `diagnosis-rules.md` 항목 추가. 스킬 카탈로그(en/kr)에 humanize-korean 행 추가(기존 미기재).

## 2026-09-01 — v3.3.1

### Fixed

- **Codex 모델 핀 잔존물 제거 — 문서가 없는 동작을 설명하던 드리프트.** 2026-08-01 에 `cross-review.sh` 의 `--model gpt-5.6-sol` 핀을 제거했으나(모델이 없거나 이름이 바뀌면 조용히 실패하므로), `hook-reference`(en/kr)는 여전히 `codex review --model gpt-5.6-sol` 과 `CODEX_MODEL` 환경변수 오버라이드를 안내하고 있었다. 스크립트에는 둘 다 존재하지 않아, 문서를 보고 `CODEX_MODEL` 을 설정해도 아무 효과가 없었다. `peer-reviewer`(CLI/IDE)의 Codex 절차에 남아 있던 모델 핀 지시도 함께 걷어내 스크립트와 정책을 통일했다 — 이제 세 표면 모두 로컬 CLI 기본 모델을 쓴다. `test/peer-reviewer.test.js` 가 네 표면의 핀 안내를 `cross-review.sh` 의 실제 동작과 대조해(양방향 — 핀을 되살리면 문서도 함께 갱신되도록) 재발을 막는다.

## 2026-09-01 — v3.3.0

### Added

- **`--provider=mixed` — 세 번째 모델 사용 패턴 (Fable 오케스트레이션 + GPT-5.6 Sol 서브에이전트)** — 오케스트레이터(`kiro-cli`)만 `claude-fable-5` 로 핀하고, 그 외 **전 역할을 티어와 무관하게 `gpt-5.6-sol`** 로 평탄화한다(`ROLE_MODEL_OVERRIDES` + `TIERS.*.providers.mixed`). 운영 노트는 글로벌 플래그가 아니라 **각 에이전트 모델의 패밀리**(`familyOfModel`)를 따라 주입되어, 한 설치 안에서 Claude 노트(Fable)와 GPT 노트(Sol)가 공존한다. effort 안내 경로도 오케스트레이터 모델의 패밀리로 결정(`effortSettingsForModel` — Fable 은 `output_config.effort`).
- **Fable 미서빙 폴백(opus-5 max)** — Kiro 는 미서빙 모델로 핀된 에이전트를 `chat.defaultModel` 로 폴백시키므로, mixed 설치가 `claude-opus-5` + effort `max` 를 대체 오케스트레이터로 지정하는 `kiro-cli settings` 명령 2줄을 출력한다(`MIXED_ORCHESTRATOR_FALLBACK` SSOT).
- **대화형 설치 provider 3옵션** — anthropic 위주 / openai 위주 / mixed(Fable+GPT)를 방향키로 선택. 요약에 실제 오케스트레이터 식별자(`identifierForRole`)와 mixed 폴백 안내를 표시.
- `cross-review.sh` 에 mixed 분기 — Codex 를 먼저 부르고(Fable 산출물의 cross-family), Claude Code 가 Sol 산출물 쪽을 담당한다.

### Changed

- **디폴트 effort 를 `max` 로 상향** (`DEFAULT_EFFORT`) — 추론 모델/추론이 필요한 작업은 기본으로 최대 추론 예산에서 시작한다. `ROLE_EFFORT` 는 올리는 예외가 아니라 **낮추는 예외 목록**이 되었다(refactor-cleaner·translator-docs → `low`). 하네스 가이드레일은 보안 중심 최소(결정적 게이트 2개)를 유지한다.
- **ponytail 전면 주입(무조건)** — `apply-ponytail.js` 의 `EXEMPT` 를 정책적으로 비웠다. 하네스는 ponytail 을 단일 중심 원칙으로 유지하며 반대 논리를 두지 않는다. 이전 제외 11개 역할(security-reviewer, deep-researcher, devops, peer-reviewer, database-reviewer, e2e-runner, tech-fidelity-auditor, doc-quality-detector, doc-clarity-reviewer, tech-doc-writer, tech-writer-monolith)의 CLI/IDE 정의 22개 파일에 요약 블록을 추가 주입해 **전 에이전트(서브에이전트 포함)가 상속**한다. 전수·정밀 역할의 긴장은 요약본 내부의 review-lens 문장과 "Never lazy about … anything explicitly requested" 로 해소한다. `test/ponytail.test.js` 가 빈 EXEMPT 와 전면 커버리지를 강제한다.
- 운영 노트 주입 기준을 provider → **에이전트 모델 패밀리** 로 변경(anthropic/openai 단독 설치에서는 기존과 동일한 결과).

### Fixed

- `apply-model-policy.js` 의 usage/오류 메시지가 하드코딩된 `anthropic|openai` 대신 `PROVIDERS` 에서 파생되도록 수정.

## 2026-08-18 — v3.2.0

### Changed

- **devops MCP 를 상주 프록시(:9092)에서 온디맨드 stdio 로 전환.** 이제 도구를 실제로 쓸 때만 프로세스가 뜨고 세션과 함께 사라진다 — 평소 `docker ps` 에 아무것도 없고, 지켜야 할 HTTP 엔드포인트도 없다. 백엔드는 호스트 `uvx`(awslabs 공식, 버전 핀) + terraform 의 `docker run -i --rm`(핀된 이미지)이다.

  v3.1.0 의 프록시는 **콜드스타트를 우회하려고** 만든 것이지 원인을 고친 게 아니었다. 원래 실패는 서버마다 `docker run` 을 띄우면서 태그를 핀하지 않아 첫 이미지 pull 이 14~20초 걸려 MCP 초기화 타임아웃을 넘긴 것이었다. 버전을 핀하고 호스트 `uvx` 로 옮기면 pull 자체가 없어진다 — 실측 warm-cache handshake 는 terraform 0.47초, aws-documentation 0.58초, cloudwatch 1.6초, aws-pricing 2.0초, aws-iam 2.1초, aws-billing 3.1초, aws-ecs 4.9초로 전부 타임아웃 여유 안에 든다. 따라서 프록시는 불필요했다.

  부수 효과로 보안·운영이 개선된다: `~/.aws` 를 마운트한 **무인증 `:9092` 엔드포인트가 사라지고**, stdio 는 호스트 프로세스라 `aws sso login --profile <name>` 이 읽기전용 마운트에 막히지 않고 즉시 반영된다. Colima 기준 상주 컨테이너 1개와 uv 캐시 볼륨 1.1GB 도 회수된다.
- **SSOT 키 변경** — `mcpProxyDevops`(baseURL + 게이트) → `mcpServersDevops`(stdio 정의). `selectMcpServers` 의 `devops` 섹션은 이제 `{command,args,env}` 를 emit 하며, 문서/제어 필드(`description`/`category`/`workloads`)는 출력 `mcp.json` 에서 제외한다.
- `ensureMcpProxy` 는 다시 범용 프록시(:9090) 전용이다. devops 쪽은 보장할 컨테이너가 없어 프로비저닝 대상이 아니다.

### Removed

- `mcp-proxy/config.devops.json`, compose 의 `devops-mcp-proxy` 서비스, `devops-uv-cache` 볼륨, install.js 의 devops 프록시 프로비저닝 — 모두 stdio 전환으로 불필요해졌다.

### Added

- 테스트 — devops MCP 가 stdio 형태(`command` 보유, `url`/`type` 없음)인지, `:9092` 흔적이 남지 않았는지(compose·config·mcp.json), docker 백엔드는 terraform 하나뿐이며 `-i --rm` + 태그 핀을 갖췄는지, 에이전트 `mcpServers` 가 카탈로그와 `command`/`args`/`env` 까지 완전히 일치하는지(드리프트 방지). 358 → 355(프록시 전용 테스트 4건 제거, stdio 검증 1건 추가).
- 문서 — `docs/{en,kr}/mcp-reference.md` 에 "왜 프록시가 아니라 stdio 인가"와 실측 지연표, 콜드스타트 워밍 명령 추가. `mcp-proxy/README.md` 는 범용 프록시 전용으로 되돌리고 devops 는 stdio 임을 명시. README 영/국문 동기화.

## 2026-08-17 — v3.1.0

### Fixed

- **devops 에이전트의 MCP 서버가 전부 구동 실패하던 문제** — 원인은 클라이언트가 서버마다 `docker run -i --rm <이미지>` 를 stdio 로 띄우는 구조였다. 첫 이미지 pull 이 14~20초 걸려 MCP 초기화 타임아웃을 넘겼고, 그래서 일부가 아니라 **전부** 실패했다. 추가로 `acuvity/*` 미러 이미지는 awslabs 소스를 `minibridge` 래퍼로 감싸 기본 `mode=http`(`:8000` EXPOSED)로 뜨기 때문에 stdio 경로 자체가 취약했다. devops 전용 mcp-proxy 컨테이너(`:9092`, streamable-http)를 도입해 상주 프로세스가 그 비용을 기동 시 한 번만 내도록 바꿨다. 7개 서버 전부 `initialize` + `tools/list` 로 실측 검증(총 118개 도구).

### Changed

- **devops MCP 백엔드를 AWS 공식 `awslabs` 서버로 교체** — 서드파티 `acuvity/*` 미러 대신 `uvx` 로 실행하며 버전을 핀했다(`aws-documentation@1.1.30`, `cloudwatch@0.1.8`, `aws-ecs`(`--from awslabs-ecs-mcp-server@0.1.34`), `aws-pricing@1.0.34`, `aws-billing-cost-management@0.0.33`, `aws-iam@1.0.25`). `terraform` 은 기존 `hashicorp/terraform-mcp-server:1.0.0` 사이드카를 내부 HTTP 로 재사용한다.
- **프록시를 두 개로 분리 — 자격증명 격리.** 범용 프록시(`:9090`, `--mcp-proxy` opt-in)와 devops 프록시(`:9092`, `cloud`/`finops` 워크로드면 티어 무관 자동 기동). `~/.aws` 를 읽기전용 마운트하는 컨테이너는 devops 쪽 하나뿐이라, brave/github/obsidian 같은 범용 백엔드가 AWS 프로필·SSO 토큰과 같은 파일시스템에 놓이지 않는다. 두 엔드포인트 모두 `127.0.0.1` 바인딩(무인증).
- **SSOT 구조 변경** — `mcp-configs/mcp-servers.json` 의 `mcpServersDocker` 를 `mcpProxyDevops`(baseURL + 워크로드 게이트)로 대체했다. `selectMcpServers` 의 반환 키도 `docker` → `devops` 로 바뀌고 `{type:"http",url}` 을 emit 한다. `ensureMcpProxy` 는 `service` 파라미터를 받아 `docker compose up -d <서비스>` 로 필요한 프록시만 띄운다(서비스명을 생략하면 AWS 자격증명을 마운트하는 컨테이너가 의도치 않게 함께 떴다).
- **쓰기 정책을 명시적으로 고정** — `aws-ecs` 는 `ALLOW_WRITE=false`, `aws-iam` 은 서버 기본값인 read-only 를 유지한다(`--allow-write` 를 주지 않는 것이 곧 read-only). 쓰기 플래그가 설정에 들어가면 테스트가 빌드를 실패시킨다. 뮤테이션은 devops 에이전트의 plan → 승인 → execute 흐름(`use_aws` / `aws` CLI)이 담당한다.

### Removed

- **`aws-core` MCP 서버** — `awslabs.core-mcp-server` 가 upstream 에서 yanked 됐다(사유: "load individual MCPs"). 대체 후보인 `awslabs.aws-api-mcp-server` 는 기동 시 `~/.aws/aws-api-mcp/` 를 무조건 생성해 자격증명 읽기전용 마운트와 충돌하고(`OSError: [Errno 30] Read-only file system` 실증), 기능도 Kiro 내장 `use_aws` 와 겹친다. 범용 AWS API 호출은 `use_aws` 또는 `aws` CLI 로 처리한다 — 그래야 뮤테이션이 승인 흐름 안에 남는다.

### Added

- `mcp-proxy/config.devops.json` — devops 프록시 백엔드 정의(7개 서버, 자격증명·쓰기 정책·제거 근거 주석 포함).
- `mcp-proxy/docker-compose.yaml` 에 `devops-mcp-proxy` 서비스 — `127.0.0.1:9092`, `${HOME}/.aws:/root/.aws:ro`, `uvx` 패키지 캐시 볼륨(`devops-uv-cache`).
- `KIRO_HARNESS_SKIP_PROXY_PROVISION` — 실제 설치를 수행하는 e2e 테스트가 호스트의 docker 상태를 바꾸지 않도록 프로비저닝만 끄는 탈출구. 프로비저닝 분기 자체는 mock 으로 전수 검증한다.
- 테스트 — 두 프록시의 dangling URL 방지(카탈로그 이름 ↔ 실제 백엔드 정합), 포트·루프백 바인딩·읽기전용 마운트 검증, 버전 핀 강제, 쓰기 플래그 금지, `aws-core` 부재 회귀 가드(카탈로그·config·CLI/IDE 에이전트 4곳), 에이전트 ↔ 카탈로그 서버 집합 정합, compose 서비스명 명시 검증, 프록시 없는 설치에서도 devops MCP 가 `:9092` URL 인지 확인하는 e2e. 총 349 → 358.
- 문서 — `docs/{en,kr}/mcp-reference.md` 두 프록시 구조로 재작성, `mcp-proxy/README.md` 에 devops 프록시 기동·검증·버전 갱신·트러블슈팅 절 추가, README 영/국문 동기화.

## 2026-08-16 — v3.0.0

### Added

- **CLI 3.0(v3 엔진) 훅 포맷 지원 — `--cli-version 2|3`** — Kiro CLI 3.0(`kiro-cli --v3`)은 에이전트 JSON 의 camelCase embedded hooks 를 읽지 않는다(공식 브레이킹 체인지). `--cli-version 3` 으로 설치하면 두 게이트 훅(pre-write-guard, pre-push-guard)을 독립 `.kiro/hooks/*.json`(version v1, `PreToolUse` PascalCase 트리거, v3 도구 태그 matcher `write`/`shell`)으로 외부화하고, v3 엔진이 무시할 embedded `hooks` 필드를 설치본에서 제거한다(죽은 설정 잔존 방지). 게이트 셸 스크립트는 두 버전 공통. 기본값 `--cli-version 2` 는 기존 2.x embedded 설치를 바이트 동일하게 유지한다(회귀 가드 테스트 포함). 매니페스트·`--status` 에 `cliVersion` 기록. 에이전트 설정 자체는 v3 에서 하위 호환이며, `toolsSettings`→`permissions` 전환은 Kiro 공식 도구(`/upgrade-agent`, `kiro-cli agent migrate`)를 안내한다.

## 2026-08-16 — v2.0.0

하네스 최소화 릴리스. 상위 프로젝트(my_harness_for_claude_code)의 최소화 작업(훅 축소·상시 rule 다이어트·플로우 정리)을 Kiro 에 맞게 반영하고, AWS 인프라·Terraform 작업에 최적화했다.

### Removed

- **RDBMS 설계 자산 제거 → easy-rdbms 플러그인으로 분리** — `mysql-guideline`·`postgres-guideline`·`rdbms-naming`·`database-migrations` 스킬 4종과 `rdbms-data-modeler` 에이전트(CLI/IDE)를 삭제했다. RDBMS 설계·마이그레이션은 별도 플러그인(easy-rdbms)이 담당하며, 필요 시 그쪽에서 다시 가져온다. **NoSQL(mongodb/dynamodb)·duckdb·분석 자산은 유지**: `mongodb-guideline`·`mongodb-patterns`·`dynamodb-guideline`·`duckdb-patterns`·`clickhouse-io` 는 남고, ORM 앱 패턴(`prisma-patterns`·`kotlin-exposed-patterns`·`jpa-patterns`)과 캐시(`redis-patterns`)도 DB 설계가 아니므로 유지. 워크로드 키 `mysql`/`postgres` 와 카테고리 leaf(`data.mysql`/`data.postgres`/`data.aws-rds`) 제거, `data` 카테고리는 분석(duckdb/python-data/aws-analytics) + NoSQL 설계(mongodb/dynamodb)로 정리. 스킬 138 → **134**, 워크로드 31 → **29**.
- **이벤트 자동화 훅 3종 제거 (IDE 5→2)** — `review-on-stop`·`capture-lessons`·`changelog-on-commit` 을 제거했다. 매 턴/커밋마다 에이전트 프롬프트를 태우는 자동화는 토큰 대비 효용이 낮고 온디맨드 대체물이 이미 있다: 리뷰는 code-reviewer 에이전트·`cross-review.sh`, 교훈은 `lessons-learned` 스킬, CHANGELOG 는 저장소 규약(steering). IDE 훅은 CLI 티어와 대칭인 **결정적 게이트 2개**(pre-write-guard, git-pipeline-guard)만 남는다.

### Changed

- **상시 steering 축소 — minimal-core 고정** — IDE always-on 이 6파일(coding-style/security/testing/git-workflow/product/ponytail, ~13KB)에서 **2파일**(`minimal-core.md` + `ponytail.md`, ~3.2KB)로 줄었다. `rules/common/minimal-core.md` 신설: 작업 방식·보안 경계·git 파이프라인·**AWS/Terraform 게이트**를 압축한 상시 digest. CLI 글로벌 steering 에도 동일 digest 를 설치해 두 티어의 상시 규칙이 일치한다(AGENTS.md + minimal-core + ponytail).
- **AWS 인프라·Terraform 최적화** — kiro-cli 오케스트레이터 프롬프트에 "AWS & Terraform Default Flow" 섹션 신설: 조회는 세션 직접(describe/list/plan), 변경은 전부 `devops` 위임, Terraform 게이트(`fmt`→`validate`→`plan` 제시→승인→`apply`), provider 버전 핀 + lock 파일 커밋, terraform/aws-documentation MCP 우선, 변경 전 blast radius·비용 1줄 명시. AGENTS.md 위임 규약에도 인프라 게이트 항목을 추가해 오케스트레이터-서브에이전트 흐름이 모순 없이 이어진다.
- **database-reviewer 를 NoSQL 전담으로 재작성** — PostgreSQL 전용 프롬프트(RLS/psql)를 MongoDB(ESR 인덱스·aggregation·write concern)·DynamoDB(PK/SK 액세스 패턴·GSI·핫 파티션·RCU/WCU) 리뷰어로 교체. RDBMS 리뷰는 easy-rdbms 플러그인 소관임을 명시해 역할 경계가 겹치지 않는다.
- 생존 스킬 8종(aws-cloud, aws-lakehouse, log-data-offloading, mle-workflow, prompt-optimizer, prisma-patterns, redis-patterns, mongodb-patterns)의 삭제 자산 참조를 재배선하고, 문서(en/kr 8쌍)·legacy 매니페스트·검증 카운트를 동기화했다.

## 2026-08-15

### Added

- **설치 시 모델 프로바이더 프로필** — `node install.js <cli|ide> --provider=anthropic|openai`와 대화형 provider 선택을 추가했다. 역할별 모델뿐 아니라 provider별 effort 설정 경로(Claude `output_config.effort`, GPT `reasoning.effort`), 컨텍스트 운영 노트(Claude 1M, GPT 272K), cross-family 리뷰 우선순위를 모든 설치 에이전트에 함께 적용한다. 저장소의 Anthropic-first 소스 자산은 변형하지 않아 글로벌·워크스페이스별로 다른 provider를 안전하게 설치할 수 있다.

### Changed

- **OpenAI 라우팅 교정** — 존재하지 않던 `gpt-5.6` / `gpt-5.6-mini` / `gpt-5.6-nano` 매핑을 Kiro 실제 ID인 `gpt-5.6-sol` / `gpt-5.6-terra` / `gpt-5.6-luna`로 교체했다.
- **provider-aware cross review** — Anthropic 설치는 Codex를, OpenAI 설치는 Claude Code를 독립 cross-family primary로 먼저 실행하고 나머지 CLI는 same-family 보강으로 표시한다. 매니페스트와 `--status`에도 provider를 기록한다.
- **문서 동기화** — README 영문·국문과 모델 라우팅 가이드를 설치 시 전환, provider별 effort 경로, Sol/Terra/Luna 특성 및 최신 Kiro 가용성에 맞췄다.

### Fixed

- `apply-model-policy.js --provider=openai`가 소스 에이전트 66개를 영구 변형해 Anthropic 기준 검증과 프로젝트별 provider 혼합을 깨뜨리던 경로를 정상 설치 플로우에서 제거했다. 해당 스크립트는 명시적 소스 재핀용 유지보수 도구로만 남기고 경고를 출력한다.

## 2026-08-06

### Added

- **ponytail 원칙을 서브에이전트 정의에 주입** — `scripts/apply-ponytail.js` 신설. `rules/common/ponytail.md`(lazy senior dev)의 요약본을 CLI 에이전트 JSON 의 `prompt` 필드와 IDE 에이전트 마크다운 본문에 주입한다. 대상 42개 파일 = **22개 역할** × 두 티어. 주입은 멱등이고, `--list`(적용/제외 역할 조회)·`--dry-run` 을 지원한다. CLI JSON 은 `prompt` 한 줄만 재작성(라인 보존)하고 주입 후 `JSON.parse` 로 검증해 깨진 결과는 쓰지 않는다.
  - **왜 steering 이 아니라 정의에 넣는가**: `rules/common/ponytail.md` 는 IDE always-on steering 과 CLI 글로벌 steering 으로만 설치된다. CLI 2.7+ 기본 리소스 상속을 끄면(`chat.disableInheritingDefaultResources true` — README 가 격리 워크스페이스에 권장하는 설정) 서브에이전트가 그 steering 을 받지 못한다. 정의에 심으면 상속 설정과 무관하게 유지된다.
  - **제외 12개 역할** — 상세·전수·정밀 절차가 산출물의 본질이라 "적게 하라"가 곧 누락이 되는 역할: security-reviewer, deep-researcher, devops, peer-reviewer, rdbms-data-modeler, database-reviewer, e2e-runner, tech-fidelity-auditor, doc-quality-detector, doc-clarity-reviewer, tech-doc-writer, tech-writer-monolith. 정책 SSOT 는 `apply-ponytail.js` 의 `EXEMPT`·`BRIEF`.
  - 리뷰·판정 역할에는 "authoring 이 아니면 리뷰 렌즈로 적용하고 지적은 통합하라"는 한 줄이 함께 들어가 기존 리뷰 체크리스트와 충돌하지 않는다.
  - `test/ponytail.test.js` 9건 — 누락·오주입·멱등성·`prompt` 외 필드 보존·frontmatter 없는 파일 무시·EXEMPT 목록 드리프트·원문 대비 핵심 문구 드리프트.
- **Kiro Crew 통합 가이드** — `docs/en/crew-integration.md`, `docs/kr/crew-integration.md` 신설. `kiro-cli crew` 는 채팅 기능이 아니라 **런처**이고(2.16.1 실측: "Launch Kiro Crew, installing it if it is not already installed"), Crew 는 Gateway(기본 포트 5476)를 띄우는 Apache-2.0 별개 런타임이다. 하네스와의 접점은 하나로 요약된다: **Crew 는 `~/.kiro/agents/` 에서 에이전트 정의를 읽는다 — 하네스 CLI 글로벌 티어가 설치하는 바로 그 디렉터리다.** 따라서 `install.js cli --scope global` 이 이미 Crew 의 에이전트 소스를 채우고, ponytail 주입도 `prompt` 에 있으므로 함께 따라간다. 문서는 확인된 사실과 **공식 문서에 명시되지 않은 항목**(모델 핀 인정 여부, 하네스 JSON 의 추가 필드 처리, steering·skills·MCP 상속, 훅 스키마 공존)을 구분해 표기하고, 서브에이전트 실제 제약(동시성 3–32, 30분 하드 타임아웃, 승인 모드 상속)에 맞춘 역할 분담과 Gateway 보안 주의를 담았다.
- **저장소 작업 규약 steering** — `.kiro/steering/repo-conventions.md`. 문서는 항상 영/한 양쪽 동시 갱신(번역은 `translator-docs` 위임), 코드 변경 시 `npm run bump` 로 매니페스트 버전업, CHANGELOG 날짜 섹션, 커밋 전 `npm test`, ponytail 재적용 절차를 고정했다. 사람이 기억해야 하는 절차는 잊힌다.

### Changed

- **README·README-KR** — 'What Gets Installed > Agents' 소절에 ponytail 주입 정책과 제외 역할 표(12행)를 추가했다. 적용되는 22개 역할은 문서에 나열하지 않고 `node scripts/apply-ponytail.js --list` 로 조회하게 해 드리프트 소스를 만들지 않는다. 문서 표에 Kiro Crew 가이드 링크를 추가했다.
- **에이전트 42개 파일** — 프롬프트/본문 말미에 ponytail 요약 블록이 들어갔다. CLI JSON 22개는 `prompt` 한 줄 치환, IDE 마크다운 20개는 본문 14줄 추가. 그 외 필드·키 순서·들여쓰기는 보존된다.

### Known issues

- `test/mcp-proxy.test.js` 의 `install.js ide --mcp-proxy` e2e 1건이 로컬에서 실패한다. 원인은 코드가 아니라 작업 트리 오염 — `mcp-proxy/config.generated.json` 이 파일이 아니라 **디렉터리**로 존재해 테스트 정리 단계의 `rmSync` 가 `EISDIR` 을 던진다. git 미추적 경로이며 이번 변경과 무관하다.

## 2026-08-01

상위 프로젝트(`my_harness_for_claude_code` v0.3.0)의 변경을 Kiro 하네스에 맞게 반영했습니다. 문자 그대로 옮기지 않고, Kiro 쪽 실측 근거가 있는 것만 적용했습니다(아래 "적용하지 않은 것" 참조).

### Changed

- **Fable 티어 제거 — Opus 5 가 천장** — `model-policy.js`에서 `frontier` 티어와 `FRONTIER_FALLBACK`을 제거해 4-티어 → **3-티어**(`deep-reasoning` / `balanced` / `cost-optimized`)로 정리. `kiro-cli` 오케스트레이터는 `deep-reasoning`(`claude-opus-5`)으로 이동 — 천장 위의 티어를 찾지 않는다. `--frontier-model` 플래그와 대화형 설치의 오케스트레이터 모델 프롬프트를 완전히 제거하고, 매니페스트 키를 `frontierModel` → `orchestratorModel`로 변경.
- **천장 위로 가는 두 축 신설** — (1) **안으로**: `EFFORT_LADDER`(`low`→`medium`→`high`→`xhigh`→`max`)·`ROLE_EFFORT`·`effortForRole()`·`escalateEffort()`. Kiro가 실제로 지원하는 손잡이(`kiro-cli chat --effort`, `chat.modelDefaults`의 `output_config.effort`)에 매핑되며, effort는 에이전트 JSON 필드가 아니라 세션/설정 값이라 설치기가 **실행할 명령을 출력**한다(`printEffortHint`). (2) **옆으로**: `CROSS_FAMILY` — 다른 모델 패밀리로 넘길 기준 4개, 하네스에 남길 기준 3개, 그리고 철칙 "**외부 패밀리를 유일한 독자로 두지 않는다**". `escalateEffort('max')`가 `null`을 반환하는 것이 곧 옆으로 가라는 신호다.
- **cross-review Codex 모델 핀 제거** — `gpt-5.6-sol` 고정을 걷어내고 로컬 CLI 기본 모델을 쓴다. 특정 모델에 핀하면 그 모델이 없거나 이름이 바뀔 때 조용히 실패한다.
- **`lab` 워크로드 키 제거** — `skills/*/SKILL.md` 어디에도 `workloads: [... lab ...]` 태그가 없어(실측 0개) `--workload=lab`이 아무것도 설치하지 않는 죽은 키였다. `treeCoverage()`의 lab 예외도 함께 제거해 이제 **모든** 워크로드가 카테고리 트리에서 도달 가능해야 한다(커버리지 예외 없음). 상위 프로젝트는 이 키를 유지했지만 그쪽엔 lab 태그 자산이 7종 있다 — Kiro엔 없다.
- **apple 허위 3분할 제거** — `--dev-apple=core|platform|product` 세 소분류가 모두 동일하게 `['swift']`로 수렴해 선택이 아무 차이를 만들지 못했고, `product` 라벨("App Store/성장/법무")은 **존재하지 않는 자산을 약속**했다. 세분화를 없애고 `--dev=apple` → `[swift]` 단일 leaf로 정리(swift 개발 스킬 4종은 그대로 유지 — 실제 자산이다).
- **`capture-lessons` 훅 설명 정정** — "자기 진화 루프의 일부" → 교정이 반복되면 `lessons-learned.md`에 한 줄 교훈을 넣는 것.
- **`npm test`가 검증기까지 실행** — `validate-agents` → `validate-models` → `validate-baseline` → `validate-counts` → `node --test` 순서. 유닛 테스트만 돌리려면 `npm run test:unit`.

### Added

- **규모 기반 버전 범프 `scripts/bump-version.js` (`npm run bump`)** — `install.js`는 설치 시 `package.json`의 version을 매니페스트 `sourceVersion`으로 기록하고 `--status`에서 `compareSemver`로 outdated를 판정한다. 그런데 version이 최초 커밋 이후 한 번도 오르지 않아(`git log -G'"version":' -- package.json` 결과 커밋 1개) 소스가 382파일 바뀌어도 영구히 "up to date"로 보였다 — 게이지는 붙어 있는데 바늘을 아무도 안 움직인 상태. 사람이 기억해야 하는 절차는 잊히므로 규모 판정을 기계가 한다: **자산 구성 변경(`agents/`·`skills/` 파일 추가·삭제) 또는 변경 파일 ≥10 또는 churn ≥300 → `minor`**, 그 외 변경 → `patch`, 변경 없음 → 범프 안 함. baseline은 version 라인이 마지막으로 바뀐 커밋이며, `"version":`의 발생 *횟수*는 값이 바뀌어도 그대로라 pickaxe(`-S`)가 아니라 `-G`로 찾는다. 적용은 `npm version --no-git-tag-version`에 위임해 `package-lock.json`의 version 두 곳(root·`packages[""]`)을 맞추는 코드를 다시 쓰지 않는다. 미커밋·untracked 변경도 규모에 포함한다 — 범프는 커밋 직전에 돌리는 것이 자연스럽고, 커밋된 것만 보면 지금 만든 변경이 판정에서 빠진다. 정책은 `rules/common/git-workflow.md`의 "Version Bump" 절에 명문화. 이 방식의 첫 적용으로 **v1.0.0 → v1.1.0**.
- **git 파이프라인 강제 (브랜치 → 커밋 → 푸시 → PR → 머지)** — `agents/cli/hooks/pre-push-guard.sh` 신설: Kiro `preToolUse` 이벤트(matcher `execute_bash`)로 `git push`를 가로채 대상이 기본 브랜치(`origin/HEAD`, 없으면 실재하는 `main`/`master`)면 `exit 2`로 차단하고 남은 파이프라인 단계를 안내한다. refspec의 **목적지(dst)** 로 판정하므로 `git push origin feat/x:main`도 잡히고, 값을 먹는 옵션(`-o`)의 값을 remote로 오인하지 않는다. 예외: 태그 전용 푸시(`--tags`)·브랜치 삭제(`--delete`/`-d`)·원격 없는 로컬 레포·git 레포가 아닌 디렉터리·JSON 파싱 실패. 우회: `KIRO_ALLOW_MAIN_PUSH=1`. IDE 티어에는 동등한 `git-pipeline-guard` 훅을 추가했고, 정책 본문은 `rules/common/git-workflow.md` 최상단에 6단계로 명문화했다.
- **cross-review blast radius 프리앰블** — 두 리뷰 축에 diff를 넘기기 전에 "바뀌지 않았지만 검토할 파일"을 뽑는다. (a) 역참조 — 바뀐 모듈을 `require`/`import` 하는 파일, (b) 동반변경 — 히스토리상 같은 커밋에 자주 등장한 파일(import 관계가 없어도 잡힌다). 인덱스를 만들지 않으므로 stale 될 것이 없다. diff에 이미 포함된 파일(untracked 신규 파일 포함)은 제외하고, 20개를 넘으면 상위 20개만 쓰면서 **잘랐다는 사실을 리포트에 남긴다**(조용한 절단 금지).
- **카운트 정합 검증기 `scripts/validate-counts.js`** — 문서가 주장하는 수치(스킬 수·IDE 훅 수·CLI 훅 스크립트 수·오케스트레이터 훅 수·모델 티어 수)를 **실측값**과 대조한다. "140개 스킬"이라는 문장은 그 자체로 모순이 없어서 사람 리뷰와 교차 모델 리뷰를 둘 다 통과한다 — 숫자의 *출처*와 대조하는 것만이 이 부류를 잡으므로 기계가 한다. 주장은 명시 등록제이며, 등록된 패턴이 **하나도 매치되지 않으면** 그것도 실패로 본다(pattern-rot — 문구가 바뀌어 검증기가 조용히 무력화되는 것을 막는다).

### Removed

- **`continuous-learning-v2` 스킬 (10파일, 3,973줄)** — 관측만 하고 아무것도 만들지 못한 자기진화 층. 하드 증거: `~/.local/share/harness-homunculus`에 `instincts/` 27개·`evolved/` 27개 디렉터리가 있으나 그 안의 **파일은 0개**, `ecc-homunculus`도 0개. 더구나 Kiro 쪽에는 `observe.sh`·`instinct-cli.py`를 호출하는 훅·에이전트가 **하나도 없다** — 설치되지만 아무도 부르지 않는다. 반면 유지한 `lessons-learned`는 실제 프로젝트에서 31줄·55줄이 기록되어 있다. 산문 의존 정리 후 제거: `lessons-learned`·`iterative-retrieval`·`strategic-compact`의 참조를 생존 대체물로 재배선, legacy baseline 매니페스트·skill-catalog(en/kr) 항목 제거.
- **`enterprise-agent-ops` 스킬 (51줄)** — 코드블록이 단 하나도 없는 순수 나열형 stub이며 다른 스킬이 인용하지 않는 고립 노드였다(참조 3곳 = 문서 카탈로그 2 + legacy 매니페스트 1).

스킬 140 → **138**.

### 적용하지 않은 것 (근거)

- **apple 스킬 23종 제거** — Kiro에는 상위 프로젝트가 제거한 `apple-app-store`·`apple-design`·`apple-generators` 계열(ASO/마케팅/법무) 자산이 **애초에 없다**. Kiro의 apple 자산은 `swift-concurrency-6-2`·`swiftui-patterns`·`swift-actor-persistence`·`swift-protocol-di-testing` 4종의 순수 개발 스킬이고, 이는 다른 언어 워크로드가 받는 것과 동급의 실제 자산이다. 제거 대상은 자산이 아니라 자산을 약속만 한 **메뉴 세분화**였다(위 apple 3분할 항목).
- **lab 스킬 30종 제거** — Kiro에 lab 태그 자산이 0개다. 제거 대상은 자산이 아니라 **죽은 키** 자체였다(위 `lab` 항목).
- **`agentic-engineering` 제거** — 상위 프로젝트는 "메뉴 비노출"을 근거로 제거했으나 Kiro에서는 `--ai=agent` 카테고리로 **실제 노출**되고, 나아가 `manifests/install-modules.json`·`scripts/validate-baseline.js`·`scripts/lib/baseline-check.js`와 테스트 5개 파일이 이를 **글로벌 위임 지침의 단일 소스(R1)** 로 참조한다. 두 제거 근거(비노출·고립) 모두 Kiro에서 성립하지 않는다.
- **`context-budget`·`strategic-compact`·`production-audit`·`agent-eval`·`eval-harness`·`agent-harness-construction` 제거** — 상위 프로젝트에서는 메뉴에 노출되지 않는 lab 자산이었지만, Kiro에서는 각각 `core`·`cloud`·`ai-agent` 워크로드로 노출되어 실제 설치된다. 노출 근거로 제거할 수 없고, 서로 다른 레이어(도구 사용법 / eval 프레임워크 / 하네스 설계)를 다뤄 중복도 아니다.


## 2026-07-26

### Changed
- **모델 정책 업그레이드 — frontier `claude-fable-5` 기본 + deep-reasoning `claude-opus-5`** — fable-5 정식 가용·opus-5 출시에 맞춰 SSOT(`model-policy.js`) 갱신: frontier 티어 기본을 `claude-opus-4.8`→`claude-fable-5`로, deep-reasoning을 `claude-opus-4.8`→`claude-opus-5`로 교체. `FRONTIER_UPGRADE`(승격)를 `FRONTIER_FALLBACK`(폴백, `claude-opus-5`)으로 의미 반전(`frontierFallbackIdentifier`). `--frontier-model` 값은 `fable5`(기본)|`opus5`|`auto`로 변경(`opus48` 제거), 대화형 설치 프롬프트도 fable-5 기본으로 갱신. `apply-model-policy.js`로 에이전트 13종 재기록(frontier 1 + deep-reasoning 12).
- **OpenAI GPT-5.6 3종 매핑** — Kiro에서 gpt-5.6 전 변형이 선택 가능해짐에 따라 openai 열을 현행화: frontier/deep-reasoning→`gpt-5.6`, balanced→`gpt-5.6-mini`, cost-optimized→`gpt-5.6-nano`(기존 forward-looking gpt-5.5/5.4 대체). `--provider=openai` 전환은 이제 예정이 아닌 현행 기능.
- `model-detect.js` Legacy 식별자를 `claude-opus-4.7`→`claude-opus-4.8`로 교체(이번 마이그레이션의 잔존 스캔 대상). README(en/kr)·model-routing(en/kr)·profile-guide(en/kr)·AGENTS.md 모델 정책 서술 갱신.
- **cross-review Codex 모델 고정** — `peer-reviewer`(CLI/IDE)와 `cross-review.sh`의 Codex 호출을 `--model gpt-5.6-sol`로 고정. 스크립트는 `CODEX_MODEL` 환경변수 오버라이드를 지원하고, 지정 모델 거부 시 모델 미지정으로 1회 재시도(graceful degradation 유지). Kiro 네이티브 GPT 에이전트 쌍 대신 기존 외부 CLI 경유 구조를 유지하기로 결정(교차 하네스 다양성 보존). hook-reference(en/kr) 갱신.

## 2026-07-16

### Added
- **archify 스킬** — 아키텍처·워크플로·시퀀스·데이터플로·라이프사이클 5종 다이어그램을 self-contained HTML(인라인 SVG, 다크/라이트 테마 토글, PNG/JPEG/WebP/SVG 내보내기)로 생성. plain-language 또는 Mermaid(flowchart/sequenceDiagram/stateDiagram) 입력 지원, Node 렌더러 + ajv 스키마 검증. `[architecture, writing]` 워크로드 태그(frontmatter 신설). MIT(Cocoon-AI 기반). skill-catalog(Architecture)·README 반영, 스킬 139 → 140.

## 2026-07-14

### Added
- **Agent Focus Mode 가이드**(`docs/{en,kr}/agent-focus-mode.md`) — IDE 1.0 에이전트 포커스 모드(병렬 세션·workflow picker Spec/Plan/Bug Fix/Quick Spec)를 하네스 에이전트 묶음·DAG 오케스트레이션에 매핑. README 버전 호환성에 세션 마이그레이션·Focus Mode 항목과 docs 링크(en/kr) 추가.
- **매니페스트 설치 버전 기록** — 설치 시 `.harness-manifest.json`에 `sourceVersion`(`package.json` version)을 기록한다. `node install.js --status`가 설치 버전과 현재 소스 버전을 semver 비교해 **outdated**(갱신 필요) / ahead / up-to-date 를 안내한다(`install.js`의 `compareSemver`). `test/tier-install.test.js`에 단위·e2e 테스트 추가.
- **frontier 모델 티어(오케스트레이터 전용)** — 기본 `claude-opus-4.8`(널리 가용), 설치 시 `--frontier-model=fable5`(또는 대화형)로 Mythos-class `claude-fable-5` 승격. `model-policy.js`에 frontier tier + `FRONTIER_UPGRADE`, `install.js`가 kiro-cli model 치환 + 매니페스트 `frontierModel` 기록, `validate-models.js` 4티어 출력. Kiro CLI에 비대화형 모델 목록 명령이 없어 명시 선택 방식(미가용 모델은 `chat.defaultModel`로 폴백).
- 신규 스킬 2종 — `aws-finops`(finops 워크로드; Cost Explorer·SP/RI·rightsizing·단위경제학·showback/chargeback), `analysis-methodology`(python-data; 분석 판단층). 스킬 137 → 139.

### Changed
- **IDE 에이전트 tag-based tools 정합** — tools 누락 23종에 역할별 최소권한 태그 부여(리뷰어=`read`, build-resolver·e2e-runner·refactor-cleaner=`read/write/shell`, architect·deep-researcher=`read/web`, content-creator·article-writer=`read/write`). IDE 에이전트 32종 전부 IDE 1.0 custom agent 규격(tag-based tools) 정합.
- **hook-reference(en/kr)** — 훅 마이그레이션 흐름(레거시 배지 업그레이드, `Manual`→매뉴얼 steering 파일) 명확화 + verification date 갱신. 하네스는 v1 JSON을 직접 emit하므로 신규 설치는 훅 마이그레이션 불필요.
- **3-tier 카테고리 트리** 도입 — `install-menu.js` → `categories.js`(대분류→중분류→소분류 + CLI 플래그 파서). `cloud`에서 `finops`, `writing`에서 `research`/`report` 워크로드 분리.
- **워크로드별 프록시 config 필터링** — `proxy-config.js`가 활성 워크로드에 필요한 백엔드만 담은 `mcp-proxy/config.generated.json`을 생성.

## 2026-07-09

### Added
- **3-tier provider-agnostic model routing** — `scripts/lib/model-policy.js` is the new single source of truth mapping every agent role to a capability tier: deep-reasoning → `claude-opus-4.8` / `gpt-5.5`, balanced → `claude-sonnet-5` / `gpt-5.4`, cost-optimized → `claude-haiku-4.5` / `gpt-5.4`. `balanced` is the default tier.
- `scripts/apply-model-policy.js` — applies the tier→identifier map to all agent files (line-preserving; `--provider=anthropic|openai`, `--dry-run`). Idempotent; fails fast on unknown flags/providers and on corrupt/field-missing agent files.
- `docs/{en,kr}/model-routing.md` — tiers, per-agent assignment, hook→tier guidance, the model-ID (`/model`) dot-vs-hyphen caveat, and the OpenAI GPT-5.5/5.4 forward plan (`--provider=openai` switch).
- New skills (7): `humanize-writing` (human-like web/long-form writing), `pdf-generation`, `pptx-generation`, `docx-generation`, `xlsx-generation` (document deliverables), plus popular gap-fillers `mcp-builder` and `brand-guidelines`. Skill count 130 → 137.
- `test/model-policy.test.js` — unit tests for the SSOT policy (classification, tier identifiers, providers) and the applier's argument contract.

### Changed
- Balanced tier introduced: **47 coding-volume agents** (code-reviewer, refactor-cleaner, all language reviewers/build-resolvers, e2e-runner, database-reviewer, doc/tech writers) repinned from `claude-opus-4.8` → `claude-sonnet-5`. Deep-reasoning roles (kiro-cli, architect, security-reviewer, deep-researcher, devops, peer-reviewer, rdbms-data-modeler) stay on Opus; cost-optimized (translator-docs, article-writer, content-creator) stay on Haiku.
- `validate-models.js` now validates all three tiers (was two); `MODEL_POLICY` in `model-detect.js` derives its identifiers from the SSOT to prevent drift; `workloads.js` gains classification rules for the new skills.
- README/README-KR Models section reworked to the 3-tier table (Opus/Sonnet/Haiku) with the OpenAI forward mapping and a Model routing doc link; `agents/AGENTS.md` model policy and `docs/{en,kr}/skill-catalog.md` updated; `claude-api`, `aws-bedrock`, and `cost-aware-llm-pipeline` skills bumped from `claude-sonnet-4-6` to `claude-sonnet-5`.

## 2026-06-29

### Changed
- **IDE hooks migrated to the IDE 1.0 v1 JSON format** (`.kiro/hooks/*.json`, `{version:"v1", hooks:[...]}` with `trigger`/`matcher`/`action`), replacing the legacy `.kiro.hook` (`when`/`then`/`askAgent`) format that no longer executes on Kiro IDE 1.0. Source generator `scripts/lib/tiers.js` (`hookJson` + `HOOK_TRIGGER` event mapping) and the dogfood `.kiro/hooks/` files updated; `docs/{en,kr}/hook-reference.md` rewritten to the v1 schema and the actual installed hook set.
- Synced DB guideline skills from the Claude harness: `mysql-guideline` (+ `mysql_dev-practices.md`, `mysql_jdbc-driver.md`), `postgres-guideline`, `mongodb-guideline`, `dynamodb-guideline`, `lessons-learned`, `drawio-diagram` translated to English (startup-loaded `description` token savings); `drawio-diagram` keeps its `[architecture, writing]` workload tag.
- README/README-KR: model section reworded to "tuned for three Kiro models" (`claude-opus-4.8` default, `claude-sonnet-4.6`, `claude-haiku-4.5`); added a "Kiro Version Compatibility (CLI 2.10 / IDE 1.0)" section (v1 hooks, default resource inheritance + `chat.disableInheritingDefaultResources`, hot-reload) and a model-ID-format note.
- `docs/{en,kr}/claude-vs-kiro.md`, `migration-from-claude.md`, `profile-guide.md`: hook examples and references updated to v1 JSON.

### Added
- New skills ported from the Claude harness: `rdbms-naming` (`[mysql, postgres]`), `mongodb-patterns` (`[mongodb]`), `mle-workflow` (`[ai, python-data]`), `git-workflow` (`[core]`).
- New skill `aws-sdk-patterns` (`[cloud]`) — boto3/aioboto3 + AWS SDK for JS v3 + AWS CLI v2 usage (credential chain, retries/adaptive mode, paginators/waiters, ClientError handling, async, JS v3 command/middleware, CLI `--query`/SSO/pager). Fills the SDK/CLI coding layer below `aws-cloud` (neither harness had it).
- Ported `vite-patterns` (`[frontend]`, 12 files) — Vite 6/7 config, plugins, HMR, env vars, dev proxy, library mode, pre-bundling, build optimization, security.
- `code-reviewer` (CLI JSON + IDE MD) gained a "Focused Review Lenses" section (silent failures / type design / comments), mirroring the Claude harness consolidation of the three micro-reviewers.
- MCP catalog `_disabled`: `brave-search`, `sentry`, `time` as opt-in entries.
- `rules/README.md`: documented workload tagging + the IDE `fileMatch` auto-load convention (Kiro equivalent of Claude's `paths:` frontmatter).
- Skill count 119 → 125 (README updated).

## 2026-06-20

### Changed
- Installer migrated from profile-based selection to tier (cli/ide) × workload model; profiles (global, developer, full, etc.) are removed and replaced by tier + workload options.
- Per-language workloads split per-language rules, reviewers, and build resolvers (python, rust, go, java, javascript, typescript, node, kotlin, cpp, csharp, php, perl, swift).
- README and README-KR updated to document tier × workload commands and new installation flow.
- CLI tier no longer writes/manages `settings/mcp.json` — the global MCP config is IDE-only, so CLI installs no longer overwrite it on reinstall.

### Added
- `--review-backend` toggle to control code review agent routing: `kiro` (native reviewers) or `claude` (peer-reviewer + terminal Claude Code cross-model review; default).
- Global ↔ workspace dedup via `.harness-manifest.json`; workspace installs skip files identical to global, reducing redundancy.
- Terraform + FinOps MCP curation: terraform-mcp-server, aws-pricing (cost estimation), aws-billing-cost-management (spend tracking); wired into devops agent.
- New skills: terraform-deployment (pinned Terraform versions), aws-cloud, aws-bedrock, terminal-ops, gitignore-generator; ported from the Claude harness: redis-patterns, prisma-patterns, duckdb-patterns, hexagonal-architecture, tech-writer, dashboard-builder, drawio-diagram, production-audit, cost-tracking, python-data-analysis.
- Workload tagging system for 119 skills; skills filtered by active workload intersection.
- Tech-writer agent bundle ported from the Claude harness (CLI JSON + IDE MD, Korean, writing workload): tech-writer-monolith, tech-doc-writer, doc-quality-detector, doc-clarity-reviewer, tech-fidelity-auditor.
- `pre-write-guard` CLI hook — deterministic `preToolUse` guard (hardcoded-secret + >800-line block, exit 2) embedded in `kiro-cli.json` and shipped as `agents/cli/hooks/pre-write-guard.sh`.
- `ponytail` (lazy senior dev mode) core steering rule, installed always-on in both CLI and IDE tiers to reduce token usage by favoring minimal code over boilerplate; adapted from DietrichGebert/ponytail.
- Workload scoping for general MCP servers via a `workloads` tag — `mcpydoc` → python, `cloudflare-docs` → cloud (devops); untagged servers remain universal.

### Removed
- Profile-based install commands (global, developer, full, writer, mobile, ai, backend, frontend, architect) — use tier + workload instead.
- `manifests/install-profiles.json` and `manifests/install-modules.json` (legacy reference only; not used by current installer).
- `token-optimizer` from the default MCP catalog (now a user-local opt-in only).
