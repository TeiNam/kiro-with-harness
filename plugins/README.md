# Plugins — Claude Code 플러그인을 Kiro 자산으로

Kiro 에는 플러그인 시스템이 있다 — **Powers**(Agent Plugins 규격: 패키지 루트의 `plugin.json` + `skills/` + `mcp.json` + 1.1 의 `hooks.json`). CLI 는 V3 에서 `kiro-cli powers install <카탈로그 이름|로컬 경로>` 로 설치한다(git URL 설치는 IDE 전용 — CLI 는 먼저 clone 한다). 설치된 목록과 제거는 채팅의 `/powers` 다. 하지만 Claude Code 하네스가 `claude plugin install <name>@<marketplace>` 로 붙여 쓰는 플러그인은 대부분 Claude Code 형식(`.claude-plugin/plugin.json`, commands·agents·hooks)이라 Powers 로 바로 설치되지 않는다(2026-12-18 확인: 루트 `plugin.json` 이 있는 상위는 easy-rdbms·im-not-ai 둘뿐). Powers 는 `keywords` 가 대화에 나올 때 활성화돼, description 으로 상시 발견되는 스킬과 동작도 다르다.

그래서 이 디렉터리는 플러그인을 무조건 "설치"하지 않는다. 각 플러그인이 **실제로 무엇을 제공하는지** 확인해, Kiro 네이티브 구조(skills / steering / agents / MCP / Powers)로 옮길 수 있는 것만 옮기고, 옮길 수 없는 것은 **옮기지 않고 이유를 남긴다**.

서드파티 소스는 벤더링하지 않는다 — [mcp-proxy](../mcp-proxy/README.md) 와 같은 원칙이다. 이 레포는 카탈로그·브리지 스크립트·문서만 담고, 자산은 설치 시 상위에서 가져온다.

## 사용

```bash
# 카탈로그와 처리 방식만 본다 (네트워크 접근 없음)
node scripts/install-plugins.js --list

# 무엇을 할지 미리 본다 (기본 동작 — 쓰기 없음)
node scripts/install-plugins.js

# 실제 설치 (~/.kiro/skills/ 로)
node scripts/install-plugins.js --apply

# 일부만
node scripts/install-plugins.js --apply --only=superpowers,obsidian

# 브리지가 설치한 것만 제거 (하네스·사용자 자산은 건드리지 않는다)
node scripts/install-plugins.js --apply --uninstall
```

단일 출처는 [`catalog.json`](catalog.json) 이다. 무엇을 어떤 워크로드로 옮기고 무엇을 왜 제외하는지가 전부 거기 선언되어 있다.

## 처리 방식 4가지

| mode | 뜻 | 대상 |
|------|-----|------|
| `bridge` | 상위 git 리포에서 스킬을 가져와 Kiro 형식으로 변환 설치 | superpowers, obsidian |
| `external-cli` | 상위가 Kiro 를 지원하는 설치 경로를 이미 갖고 있다 → 그 명령을 안내한다(자동 실행·재구현 안 함) | ui-ux-pro-max, easy-rdbms(Power), security-audit, archify, aws-architecture-diagram, emil |
| `native` | Kiro 나 하네스가 이미 동등 기능 제공 → 설치하지 않고 대응물을 안내 | rust-analyzer-lsp, swift-lsp, ponytail, codex, humanize-korean |
| `incompatible` | Claude Code 전용 포맷/프로토콜에 묶여 이식이 무의미 | claude-dashboard |

## 플러그인별 판정

### bridge — 가져와서 변환한다

**superpowers** (obra/superpowers, MIT) — 개발 규율 스킬 라이브러리 15종(v7.0.1). 거의 전부 순수 마크다운이고, 헬퍼가 붙은 것도 범용 런타임(node/bash, 선택적 graphviz)만 쓴다. 14종을 설치하고 1종을 제외한다:

- `using-superpowers` — Claude 플러그인 전용 스킬 발견 부트스트랩이다. `superpowers:<skill>` 네임스페이스 호출과 "모든 응답 전 스킬 호출" 강제를 담는데, Kiro 는 스킬을 이미 자동 발견하고 네임스페이스가 없다. 강제 조항은 `ponytail`(최소 코드)·`AGENTS.md`(위임 규약)와 충돌한다.

v5.0.0 부터 `test-driven-development`·`verification-before-completion` 도 설치한다 — 같은 주제의 하네스 `tdd-workflow`·`verification-loop`(더 얇은 사본)를 걷어 내고 상위 판을 SSOT 로 삼았다(Claude 하네스와 같은 결정). 이미 브리지를 돌린 설치본은 `--apply` 를 한 번 더 실행해야 두 스킬이 들어온다. `using-git-worktrees` 는 하네스 `rules/common/git-workflow.md`(브랜치·커밋·PR 파이프라인)와 겹치지 않는다 — 격리 워크스페이스 확보 기법이다.

**obsidian** (kepano/obsidian-skills, MIT) — 볼트 콘텐츠 스킬 7종. 3종(`obsidian-markdown` / `obsidian-bases` / `json-canvas`)은 파일 포맷 지식만 담은 순수 지시문이라 의존 없이 동작하고, 4종(`obsidian-cli` / `obsidian-headless` / `defuddle` / `knap`)은 외부 CLI 가 없으면 그 스킬만 무동작이다. 상위가 2026-12 에 스킬을 `plugins/obsidian/skills/` 로 옮겨 카탈로그 `skillsPath` 도 그 경로다. 하네스 `obsidian-plugin-develop`(플러그인 저작·리뷰·릴리스)과 영역이 달라 중복이 아니다 — 이쪽은 볼트 콘텐츠 편집이다.

### external-cli — 상위 설치 경로를 쓴다

스킬형 4종은 vercel-labs `skills` CLI 로 받는다. `skills` 1.11 은 `-a kiro-cli -g` 를 `~/.kiro/skills/<이름>` 으로 복사한다(2026-12-18 실측). 갱신은 같은 명령을 다시 실행한다.

| 항목 | 명령 | 메모 |
|---|---|---|
| **security-audit** (Cloudflare, MIT) | `npx -y skills add cloudflare/security-audit-skill --skill security-audit -a kiro-cli -g -y` | 하네스 `security-review` 를 대체. 전체 감사는 서브에이전트를 수십 개 띄우고, 변경 1건 리뷰는 1개다 |
| **archify** (Apache-2.0) | `npx -y skills add tt-a1i/archify --skill archify -a kiro-cli -g -y` | v5.0.0 에서 하네스 사본을 걷어 냈다 |
| **aws-architecture-diagram** (MIT) | `npx -y skills add vidanov/aws-architecture-diagram-skill -a kiro-cli -g -y` | 상위가 Kiro 전용 SKILL.md 를 배포한다. 일반 .drawio 는 하네스 `drawio-diagram` |
| **emil** (UI 폴리시·모션 23종) | `npx -y skills add emilkowalski/skills -a kiro-cli -g -y` | 맨 이름(`animate`·`choreograph` …)으로 들어온다 — 같은 이름이 이미 있으면 덮어쓰니 먼저 확인 |

**easy-rdbms** (TeiNam, MIT) — 루트 `plugin.json` 이 Agent Plugins 1.0.0 스키마라 **Kiro Power** 로 그대로 설치된다. 하네스에서 걷어 낸 RDBMS 자산의 도착지다.

```bash
d=$(mktemp -d) && git clone --depth 1 https://github.com/TeiNam/easy-rdbms "$d/easy-rdbms" && kiro-cli powers install "$d/easy-rdbms"
```

`powers install` 은 사본을 `~/.kiro/powers/installed/` 에 두고, 같은 명령을 다시 실행하면 갱신한다(3.12 실측). 그래서 clone 은 매번 새 임시 폴더로 한다. Power 의 스킬은 `keywords`(database·schema·migration·스키마·쿼리 …)가 대화에 나올 때 불러온다.

**ui-ux-pro-max** — 공식 CLI 가 `kiro` 를 1급 타깃으로 지원한다(`.kiro/steering/` 로 설치, 프로젝트 단위). 핵심 스킬이 로컬 검색 DB 를 `scripts/search.py` 로 조회하므로 Python 3.x 가 필요하다.

```bash
npx -y ui-ux-pro-max-cli init --ai kiro
```

브리지는 이 명령들을 자동 실행하지 않고 안내만 한다.

### native — Kiro 나 하네스에 이미 있다

| 플러그인 | 대응 |
|---|---|
| **rust-analyzer-lsp**, **swift-lsp** | `code` 툴의 LSP 연산(`find_references` / `goto_definition` / `get_hover` / `get_diagnostics` / `rename_symbol`). 두 플러그인은 LSP 서버를 선언하는 설정일 뿐이다. 바이너리(`rust-analyzer`, `sourcekit-lsp`)는 Kiro 쪽에서도 필요하다. |
| **ponytail** | `rules/common/ponytail.md` → 모든 에이전트 프롬프트에 요약본으로 주입(`scripts/apply-ponytail.js`). 전문은 always-on steering 으로도 설치한다(CLI 글로벌 `~/.kiro/steering/ponytail.md`, IDE `.kiro/steering/ponytail.md`). |
| **codex** | `peer-reviewer` 에이전트 + `--review-backend cross` 설치 시 `bash .kiro/hooks/cross-review.sh`. Kiro 안의 GPT 세션(`gpt-5.6-sol`, Enterprise 의 `gpt-6.2-astra`)도 다른 패밀리의 시각이고, 하네스 맥락을 그대로 가진다. |
| **humanize-korean** (im-not-ai) | 하네스 `skills/humanize-korean`(Kiro CLI 이식판). 상위 루트 `plugin.json` 은 Copilot 용이라 Power 로 설치하지 않는다. |

### incompatible — 옮겨도 읽을 데이터가 없다

**claude-dashboard** — Claude Code 전용 런타임(statusLine stdin 프로토콜, `~/.claude/*.jsonl`)에 전면 의존한다. 컨텍스트는 `/context show`, 세션 크레딧은 `/usage`, 모델은 `/model` 로 대체한다.

### 카탈로그에 넣지 않은 것

- **ego-browser** — ego 앱이 `~/.kiro/skills/ego-browser` 와 `~/.agents/skills/ego-browser` 를 자기 설치 경로로 링크한다. 하네스가 설치할 것이 없다. 페이지를 눈으로 확인하는 1순위 경로로 `e2e-runner` 가 참조한다.
- **eli5**, **rea-games**, **REA** — Claude Code 커맨드·Claude 전용 MCP 등록에 묶여 있고 Kiro 워크로드와 맞지 않는다.

## 변환 규칙 (Claude 스킬 → Kiro 스킬, bridge)

1. **`workloads: [...]` 주입** — Kiro 설치기가 스킬을 고르는 기준이다. 어떤 워크로드를 붙일지는 `catalog.json` 의 `defaultWorkloads` / `skillWorkloads` 가 정한다.
2. **`origin: plugin:<id>` 주입** — 하네스 자산과 구분한다. 재실행이 멱등이고 `--uninstall` 이 자기 것만 지울 수 있는 근거다.
3. **`<pluginId>:<skill>` 네임스페이스 제거** — Kiro 에는 플러그인 네임스페이스가 없다. 실재하는 형제 스킬 참조만 벗기고 그 외 문자열은 건드리지 않는다.

보조 파일(추가 `.md`, 스크립트, CSV 데이터)은 그대로 복사한다 — `SKILL.md` 만 변환한다.

## 안전 규칙

- **기본은 dry-run.** 실제 쓰기는 `--apply` 를 명시해야 한다.
- **하네스·사용자 자산을 덮지 않는다.** 설치 대상 이름이 이미 존재하면 그 스킬의 `origin` 을 보고, `plugin:<자기 id>` 가 아니면 건너뛰고 보고한다. `origin` 이 없는(사용자가 손으로 넣었을 수 있는) 스킬도 건너뛴다.
- **매니페스트 분리.** 브리지는 `~/.kiro/.plugin-manifest.json` 에, 하네스 설치기는 `~/.kiro/.harness-manifest.json` 에 기록한다. 하네스 재설치가 플러그인 자산을 지우지 않고, 그 역도 성립한다. 하네스 설치기가 은퇴 스킬을 걷어 낼 때도 `origin: plugin:` 인 것은 건드리지 않는다.
- **부분 실패를 허용한다.** git clone 실패·의존 바이너리 부재는 그 플러그인만 건너뛰고 나머지를 계속한다.

## 왜 `core` 워크로드로 넣는가

superpowers 스킬 대부분은 `core` 태그를 받아 모든 설치에 포함된다. 컨텍스트 비용은 작다 — 스킬은 progressive 로 로드되어 세션 시작 시에는 이름과 설명만 카탈로그에 실리고, 본문은 쓰일 때 읽힌다. CLI·IDE 둘 다 같다(v5.0.0 부터 IDE 도 스킬을 `.kiro/skills/` 에 네이티브로 설치한다).
