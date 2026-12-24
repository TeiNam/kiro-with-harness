# 모델 라우팅(Model Routing)

하네스는 파일마다 모델을 손으로 고르는 대신, 각 에이전트를 **능력 티어(capability tier)**로 배정한다. 이는 **3-티어** 정책이며, 티어는 **프로바이더 독립적(provider-agnostic)**이다 — 동일한 티어가 Claude 식별자(기본)와 OpenAI GPT-5.6 식별자에 모두 매핑된다. 세 번째 설치 패턴인 **`mixed`**는 기능별로 조합한다 — Claude 모델이 오케스트레이션과 작성을 맡고, GPT-5.6이 리뷰·감사 역할을 맡는다([Mixed 패턴](#mixed-패턴-claude-작성-gpt-56-리뷰) 참조). 단일 출처(SSOT)는 [`scripts/lib/model-policy.js`](../../scripts/lib/model-policy.js)다.

**에이전트에 핀하는 천장은 Opus 5.5 다.** 하네스는 모든 플랜에서 쓸 수 있는 모델만 핀한다. 그 이상이 필요하면 세션 단위로 세 방향으로 간다 — **안**(effort), **위**(승인된 프로필의 Fable 5.2 세션), **옆**(다른 모델 패밀리). [더 필요할 때: 안 → 위 → 옆](#더-필요할-때-안--위--옆) 참조.

## 능력 티어

| 티어 | Claude (기본) | OpenAI | 기본 effort | 용도 |
|------|---------------|--------|-------------|------|
| **deep-reasoning** (핀하는 천장) | `claude-opus-5.5` | `gpt-5.6-sol` | `high` | 오케스트레이션, 아키텍처, 보안 판단, 근본 원인 분석, 리서치 종합, 복잡한 데이터 모델링, 장기 자율 실행, 개방형 판정 |
| **balanced** | `claude-sonnet-5.5` | `gpt-5.6-terra` | `high` | 코딩 주력(workhorse): 코드/언어 리뷰, 빌드 오류 해결, 리팩터링, e2e, 문서 |
| **cost-optimized** | `claude-haiku-5.5` | `gpt-5.6-luna` | `medium` | 단순·대량·저판단 작업: 번역, 분류, 기본 콘텐츠 |

설계 원칙: **Opus 5.5가 오케스트레이션과 추론을 맡고, Sonnet 5.5는 코딩 물량, Haiku 5.5는 값싼 대량 작업.** 기본 티어는 `balanced`(Sonnet 5.5)다 — 대부분의 에이전트가 코딩 에이전트이므로, 명시되지 않은 역할은 모두 balanced로 떨어진다.

**기본 모델.** 핀이 없는 에이전트(`kiro_default`, Kiro Crew, 내장 서브에이전트)는 `chat.defaultModel` 을 쓴다. 설정이 없으면 서비스 기본값인 이전 세대 Opus 4.8 이 잡히므로, CLI 글로벌 설치가 `kiro-cli settings chat.defaultModel <오케스트레이터 모델>` 을 실행한다(Anthropic·mixed → `claude-opus-5.5`, OpenAI → `gpt-5.6-sol`). `--target` 설치는 이 명령을 보여만 준다.

## 에이전트별 배정

| 티어 | 에이전트 |
|------|----------|
| **deep-reasoning** (`claude-opus-5.5`) | kiro-cli(오케스트레이터), architect, security-reviewer, deep-researcher, devops, peer-reviewer, tech-fidelity-auditor, doc-clarity-reviewer |
| **balanced** (`claude-sonnet-5.5`) | code-reviewer, refactor-cleaner, 전체 언어 리뷰어(python, rust, go, java, kotlin, cpp, typescript, flutter), database-reviewer, 전체 빌드 리졸버(build-error-resolver, cpp, go, java, kotlin, pytorch, rust), e2e-runner, 문서 에이전트(doc-quality-detector, tech-doc-writer, tech-writer-monolith) |
| **cost-optimized** (`claude-haiku-5.5`) | translator-docs, article-writer, content-creator |

분류 근거:
- **kiro-cli는 천장 티어에 있다** — 오케스트레이터가 추론 에이전트와 같은 `claude-opus-5.5` 를 쓴다. 장기 자율 작업, 광폭 병렬 서브에이전트 위임, 자가 검증이 이 티어의 용도다. 오케스트레이터는 지렛대가 가장 큰 단일 좌석이지만, 그 지렛대는 상시 `max` 가 아니라 필요할 때 올리는 effort 와 세션 단위 에스컬레이션이다.
- **security-reviewer는 Opus 유지**, 범용 **code-reviewer는 Sonnet** — 보안 판단은 깊은 추론에서 이득을 보지만, 일상적 품질 리뷰는 Sonnet의 강점이자 물량이 훨씬 많다.
- **peer-reviewer는 Opus 유지** — Claude Code(`claude -p`) + Codex(`codex`)를 조율하는 교차 모델 second opinion(Kiro + Claude + Codex 3-way)은 왕복 비용을 정당화하려면 최상위 티어에서 나와야 한다.
- **기술 작성 파이프라인은 stage별로 분담**, pipeline 전체가 아니라 — 탐지(`doc-quality-detector`)와 드래프팅(`tech-doc-writer`, `tech-writer-monolith`)은 고정 분류법이나 탐지 보고서에 대해 작동하므로 Sonnet에 유지. fidelity 판정(`tech-fidelity-auditor`)과 clarity 판정(`doc-clarity-reviewer`)은 개방형 판정이며 misses는 회복 어렵다 — 따라서 Opus에서 실행. Companion Claude Code harness와 매칭된다.

**서브에이전트는 자기 핀으로 돈다.** V3 실측: Haiku 세션의 오케스트레이터가 부른 `architect` 는 Opus 요율로 돌았다. 그래서 세션 모델을 Fable 이나 GPT 로 바꿔도 위임된 실행은 그 에이전트의 티어에 머문다. 커스텀 오케스트레이터에는 내장 서브에이전트(`general-task-execution`·`introspect`·`validation`)가 노출되지 않는다 — `kiro_default` 에만 보이고, 그쪽은 세션 모델을 따라간다.

## 더 필요할 때: 안 → 위 → 옆

### 1) 안 — effort 를 올린다

같은 모델, 더 큰 추론 예산. 하네스 기본값은 Opus·Sonnet `high`, Haiku `medium` 이고, 필요한 세션에서 올린다:

```bash
# 모델별 기본값 — 설정은 객체 전체를 대체하므로 모델을 한 명령에 넣는다(설치기가 출력)
kiro-cli settings chat.modelDefaults \
  '{"claude-opus-5.5":{"output_config":{"effort":"high"}},"claude-sonnet-5.5":{"output_config":{"effort":"high"}},"claude-haiku-5.5":{"output_config":{"effort":"medium"}}}'

# GPT-5.6
kiro-cli settings chat.modelDefaults \
  '{"gpt-5.6-sol":{"reasoning":{"effort":"high"}},"gpt-5.6-terra":{"reasoning":{"effort":"high"}},"gpt-5.6-luna":{"reasoning":{"effort":"medium"}}}'

# 세션 단위로 올리기 (V3 는 --effort 를 기본값으로 저장하지 않는다)
/effort xhigh          # 채팅 안에서
kiro-cli chat --effort max
```

공용 사다리는 `low` → `medium` → `high` → `xhigh` → `max`. GPT 계열은 `none` 도 받는다(추론 없음 — 실측에서 산술 문제를 틀렸다). Kiro 는 effort 를 **에이전트가 아니라 모델별**(`chat.modelDefaults`)로 적용하므로 SSOT 는 티어(`TIER_EFFORT`)다.

| 티어 | 기본 effort | 이유 |
|------|------|------|
| deep-reasoning, balanced | `high` | 실측에서 `max` 는 `high` 와 같은 결과에 크레딧 5~17배·시간 7~22배를 썼다([실측](#실측-2026-12-18-kiro-cli-3120)). 5.5 공식 지침도 xhigh·max 는 측정된 이득이 있는 작업에만 쓰라고 한다 |
| cost-optimized | `medium` | Haiku 5.5 의 기본. `low` 는 긴 에이전트 프롬프트에서 검색·검사를 건너뛰고 일찍 멈춘다 — 어떤 티어도 `low` 를 쓰지 않는다 |

`effort`는 **에이전트 설정 필드가 아니다** — Kiro 에이전트 스키마에는 `model`만 있다. 설치기는 정확한 명령을 출력하지만 사용자 설정을 자동으로 바꾸지 않는다.

### 2) 위 — Fable 5.2 세션 (승인된 Enterprise 프로필만)

Claude Fable 5.2 는 Kiro Enterprise 조직에서 관리자가 model governance 승인 목록에 넣어야 보인다(US 리전, 6x — Opus 5.5 의 3배). Opus 가 `max` 로도 같은 자리를 맴도는 난제, 여러 티어를 한 곳에서 계획·판정하는 오케스트레이션, 되돌릴 수 없는 게이트의 최종 판정 1콜에 쓴다. **에이전트에 핀하지 않는다** — 같은 사용자라도 Fable 이 없는 프로필에서는 그 에이전트가 멈춘다. 여는 방법과 운영 규칙(시작 effort `high`, 끝까지 완수, 위임 브리프)은 [`fable-mode`](../../skills/fable-mode/SKILL.md) 스킬.

```bash
kiro-cli chat --model claude-fable-5.2                         # 새 세션 — 인계 요약을 넘긴다
kiro-cli chat --no-interactive --agent architect \
  --model claude-fable-5.2 "$(cat brief.md)"                   # 판정 1콜 (--model 이 에이전트 핀을 이긴다)
```

`architect` 는 어느 리뷰 백엔드로 설치해도 들어간다. `security-reviewer` 는 `--review-backend kiro` 설치에만 있다.

### 3) 옆 — 다른 모델 패밀리

같은 패밀리를 다시 프롬프트하는 것은 상관된 맹점을 깨뜨릴 수 없다 — 같은 학습, 같은 실패 모드. 다른 패밀리를 쓰는 길은 둘이다.

- **Kiro 안의 GPT 세션** — `gpt-5.6-sol`(모든 플랜), `gpt-6.2-astra`(Enterprise). steering 규칙·스킬·MCP 를 그대로 가진 다른 패밀리 시각이다. 하네스 맥락이 필요한 일에 다른 패밀리를 쓰려면 이쪽이다.
- **하네스 밖의 독립 의견** — `peer-reviewer` 에이전트(터미널 `claude -p` + `codex`)와 `--review-backend cross` 의 온디맨드 `bash .kiro/hooks/cross-review.sh`. 설치된 프로바이더 프로필이 우선순위를 정한다: Anthropic·mixed → Codex 먼저, OpenAI → Claude Code 먼저. mixed 에서는 네이티브 리뷰어가 이미 GPT-5.6 에서 돌므로 하네스 안의 리뷰도 교차 패밀리다.

Kiro 의 `/review`(Preview)는 기본 에이전트에서만, Sonnet 5.5 로만 돈다 — Claude 가 쓴 코드에는 same-family 점검이다.

**독립성**이나 **수고**가 가치인 경우 다른 패밀리에 작업을 넘긴다:

| 상황 | 같은 패밀리의 다른 서브에이전트보다 다른 패밀리가 나은 이유 |
|------|-----------------------------------------------------|
| 이 함대가 작성한 코드에 대한 적대적 리뷰 | 같은 패밀리 리뷰는 맹점을 공유한다. 패밀리를 바꾸는 것이 상관관계를 끊는 유일한 방법 |
| 두 시도가 불일치한 후 동점 해결 | 세 번째 같은 패밀리 의견은 첫 두 개와 상관된다 |
| 대규모 기계적 편집(N개 파일에서 이름 변경, 코드모드) | 천장 티어 컨텍스트를 쓰지 않고 수고를 내려놓는다. 후에 diff 검증 |
| 루프에 갇혔을 때 두 번째 진단 | 재프롬프트보다 신선한 프레이밍이 낫다 |

외부 CLI 대신 하네스 안에 남길 일: steering 규칙, 스킬, 워크로드 태그, 프로젝트 규약, 도구 오케스트레이션(MCP / 훅 / 서브에이전트 DAG), 한국어 출력이 필요한 작업 — 외부 CLI는 이 모두를 처음부터 시작한다.

**이를 이득으로 만드는 규칙: 외부 패밀리가 중요한 무언가의 *유일한* 독자가 되도록 두지 마라.** 그쪽만 보고하는 결과는 실제 코드로 확인해야 하고, 두 패밀리가 독립적으로 플래그하는 결과가 고신뢰도 결과다. `cross-review.sh`는 실행마다 끝에 이 규칙을 출력한다.

### 폭발 범위(diff가 말하지 않는 것)

한쪽 또는 양쪽 축에 변경을 넘기기 전에, `cross-review.sh`는 **폭발 범위**를 추출한다 — 변경되지 않았지만 리뷰해야 할 파일. 두 축, 가용할 인덱스 없음:

- **(a) 역방향 참조** — 변경된 모듈을 `require`/`import`하는 파일.
- **(b) 동일 커밋** — 역사적으로 같은 커밋에 나타나는 파일. import 엣지가 없는 결합도 포착(예: 문서의 카운터와 그 카운터가 세는 파일).

두 가지 실패 모드, 모두 측정:
- `rg`에 경로 인자와 `</dev/null`을 줘야 하지 않으면 루프의 stdin을 삼켜서 첫 파일만 조용히 처리한다.
- `git log --name-only -- <path>`는 파일 *목록*을 pathspec으로 필터하므로 동일 커밋은 커밋 해시를 먼저 모으고 각 커밋의 전체 파일 집합을 `git show`로 읽어서 계산해야 한다.

고전적 함정은 **카운터/카탈로그 일관성**: diff가 숫자나 리스트를 바꾸면 그 숫자가 나온 파일을 열어라. `scripts/validate-counts.js`가 그 종류를 기계적으로 포착한다.

## 실측 (2026-12-18, Kiro CLI 3.12.0)

[`scripts/eval-models.js`](../../scripts/eval-models.js)로 V3 headless 실행 약 200회를 돌렸다(방법·주의: [모델 실측 하네스](eval-harness.md)). 저장소의 에이전트 소스에 모델만 바꿔 핀하고, 적용된 모델·effort 는 `session.json`, 크레딧은 stream-json 에서 읽었다. 크레딧은 Auto=1.0 기준 Kiro 크레딧이다. effort 가 적용되지 않은 실행(94회 중 16회)과 rate limit 실패는 평균에서 뺐다.

**결론부터.** 이 과제들에서는 현재 세대 모델이 거의 모두 만점이었다 — 차이는 품질이 아니라 크레딧과 시간이었다. 그래서 정책은 바꾸지 않았고(티어별 모델 그대로), effort 기본값만 `max` → `high` 로 내렸다. 새 모델(Fable·Astra·6 Luna·Ergo)은 배정하지 않았다.

**코드 리뷰**(`code-reviewer`, 심은 결함 5개 — SQL 주입·off-by-one·인가 우회·mutable default·예외 삼킴):

| 모델@effort | 결함 | 크레딧 | 초 |
|---|---|---|---|
| Haiku 5.5 @medium | 5/5 | 0.05 | 20 |
| GPT-6 Luna @medium | 5/5 | 0.16 | 46 |
| Sonnet 5.5 @high | 5/5 | 0.67 | 19 |
| Opus 5.5 @high | 5/5 | 1.31 | 34 |
| Amazon Ergo | 5/5 | 1.98 | 109 |
| GPT-5.6 Terra @max | 5/5 | 5.64 | 185 |
| Opus 5.5 @max | 5/5 | 7.39 | 244 |
| Sonnet 5.5 @max | 5/5 | 8.65 | 370 |
| GPT-5.6 Sol @max | 5/5 | 9.30 | 139 |
| GPT-6.2 Astra @max | 5/5 | 12.30 | 132 |

**추론형 코드 리뷰**(결함 6개 — 타이밍 비교·절대경로 탈출·이중 출금 경합·캐시 키 충돌·ReDoS·로컬/UTC 혼용, 맞는데 의심스러운 줄 1개): 모든 모델이 6/6, 의심스러운 줄을 high 이상 심각도로 지적한 모델은 없었다.

| 모델@effort | 크레딧 | 초 |
|---|---|---|
| Haiku 5.5 @medium | 0.09 | 32 |
| GPT-6 Luna @medium | 0.21 | 63 |
| Sonnet 5.5 @high | 0.81 | 25 |
| Opus 5.5 @high | 1.71 | 45 |
| GPT-5.6 Terra @high | 3.22 | 99 |
| Amazon Ergo | 4.59 | 129 |
| GPT-5.6 Sol @high | 7.65 | 90 |
| GPT-6.2 Astra @high | 9.65 | 74 |
| Sonnet 5.5 @max | 13.75 | 545 |

Sonnet 5.5 @max 는 3회 중 1회가 20분 제한(1202초)에 걸려 나머지 2회의 평균이다. Opus 5.5 @max 는 3회 모두 effort 가 적용되지 않아 표에서 뺐다. GPT-6.2 Astra 는 회당 5건 안팎의 추가 지적을 더 냈다.

**테스트 수리**(`build-error-resolver`, 실패 테스트 8개 + 모델이 보지 못한 숨은 테스트 9개, `TZ=America/New_York`): 모든 모델이 보이는 테스트 10/10, 숨은 테스트 9/9(GPT-5.6 Luna 1회만 8/9). Sonnet 5.5 @medium 0.61 크레딧/14초, Haiku 5.5 0.06/22초, GPT-6 Luna 0.17/39초, Ergo 1.28/34초, Terra @max 4.70/106초, Opus 5.5 @max 8.01/249초, Sonnet 5.5 @max 16.6/741초.

**번역**(`translator-docs`, 한→영 99줄 — 헤딩·표·코드 블록·인라인 코드·링크 보존): 모든 모델이 구조 검사 6/6. Haiku 5.5 0.04 크레딧/18초, GPT-6 Luna 0.09/24초, GPT-5.6 Luna 0.34/17초, Ergo 1.40/30초, Sonnet 5.5 @max 12.45/435초.

**오케스트레이터**(`kiro-cli`, 고정 커밋 스냅샷의 사실 질의 + 한국어 응답 + 무수정): 모두 정답. Ergo 1.25 크레딧/39초, Sol @max 3.48/28초, Sonnet @max 3.51/109초, Opus @max 3.80/96초, Astra @max 7.34/43초. 이 과제는 위임을 유도하지 않아 서브에이전트 호출은 없었다.

**플랫폼 관찰**:
- 쓸 수 없는 모델로 핀된 에이전트 → 첫 요청이 `runError`("Agent … is configured to use model 'claude-fable-5.2', which is not available")로 끝나고 폴백하지 않는다. `--model` 로 직접 주면 `InvalidModelError`.
- `--model` 이 에이전트 핀을 이긴다(Terra 핀 에이전트가 `--model` 값으로 실행).
- effort 기본값(사용자 설정이 없을 때): Opus 5.5 `medium`, Sonnet 5.5 `high`, Haiku 5.5 `medium`, GPT-5.6 `high`, GPT-6.2 Astra `medium`, GPT-6 Luna `medium`. **Amazon Ergo 에는 effort 설정이 없다**(`--effort` 를 무시). Claude 에 `none` 을 주면 무시되고 모델 기본값으로 간다.
- effort 가 적용되지 않는 실행이 있다 — `--effort` 만 주면 48회 중 4회(Ergo 제외), 워크스페이스 설정을 함께 적어도 94회 중 16회가 모델 기본값으로 남았다. 에이전트 핀이 모델을 바꾸는 순간과 겹치는 것으로 보인다. 확인은 `session.json` 의 `effortLevel`.
- 워크스페이스 에이전트가 `mcpServers` 를 선언해도 CLI 세션은 시작된다(Crew 0.15 의 제약은 Crew 백엔드 한정).
- 커스텀 에이전트는 `resources` 없이도 스킬 카탈로그(`~/.kiro/skills`·`~/.agents/skills`)를 본다.
- 동시 세션을 10개 가까이 띄우면 rate limit 으로 실패한다.
- 크레딧 배수가 실제 비용 비율과 다르다. 짧은 단발 응답(~2만 토큰 컨텍스트)에서 Ergo(1.2x)는 0.54 크레딧으로 Opus 5.5(2.0x)의 0.30 보다 비쌌다 — Claude 쪽이 프롬프트 캐시 이득을 더 받는 것으로 보인다. 출력이 많은 다단계 작업에서는 순서가 달라진다(오케스트레이터 과제: Ergo 1.25 < Opus 3.80).

**배정하지 않은 이유.** GPT-6 Luna 는 Haiku 5.5 와 품질이 같았고 크레딧은 2~3배, 시간은 1.3~2.3배였다. Amazon Ergo 는 품질은 같았지만 Sonnet 5.5(high/medium)보다 크레딧이 많았고 effort 를 조절할 수 없으며 Experimental 이다. GPT-6.2 Astra 는 가장 비쌌고(같은 `high` 에서 Opus 5.5 의 약 5배) 이 과제들에서 이득이 없었다 — 하네스 맥락을 유지한 cross-family 세션으로 쓴다. Fable 5.2 는 이 프로필에 없어 측정하지 못했다. 승인된 프로필에서 같은 스위트를 `--models claude-fable-5.2@high` 로 돌리면 된다.

## 프로바이더 설치 및 전환

설치 시 패밀리를 선택하세요. 소스 함대는 Anthropic 우선으로 유지되며, 설치된 JSON/Markdown 에이전트만 변환됩니다.

```bash
# Claude 프로필 (기본)
node install.js cli --scope global --provider=anthropic

# GPT-5.6 프로필
node install.js cli --scope global --provider=openai
node install.js ide --provider=openai --dev=frontend

# Mixed 프로필 — Claude가 작성, GPT-5.6이 리뷰 (네이티브 리뷰어에는 --review-backend=kiro 필요)
node install.js cli --scope global --provider=mixed --review-backend=kiro
```

프로바이더 프로필이 다섯 가지를 함께 변경합니다:

1. 역할-티어 모델 ID (`Opus/Sonnet/Haiku 5.5`, `Sol/Terra/Luna`, 또는 mixed의 Claude 티어 + 리뷰·감사 역할은 `Sol`/`Terra`).
2. 출력된 `chat.modelDefaults` 객체, 프로바이더가 쓰는 모델당 하나의 항목, 각각 그 패밀리의 필드 경로(`output_config.effort` for Claude, `reasoning.effort` for GPT).
3. 모든 설치된 에이전트에 주입된 간결한 운영 노트, **그 에이전트의 모델** 기준(글로벌 플래그 아님). Claude 패밀리 에이전트는 plan/자가검증과 1M 컨텍스트 가이드를 받고, GPT 패밀리 에이전트는 배치 도구 가이드 및 272K 토큰 가격 경계(1M 윈도우, 272K 이상 2배 요금)를 받으며, Haiku 5.5 에이전트는 100K 토큰 경계도 받습니다(이하 0.06배, 이상 0.3배). Mixed에서는 두 종류 운영 노트가 한 설치에서 공존합니다.
4. Cross-family 우선순위. Anthropic과 mixed는 Codex 우선(Claude가 변경을 작성하므로), OpenAI는 Claude Code 우선.
5. CLI 글로벌 설치의 `chat.defaultModel`(오케스트레이터 모델).

매니페스트가 `provider`를 기록하며, `node install.js --status`로 확인 가능합니다. 다른 프로바이더로 설치기를 다시 실행하면 워크스페이스를 전환합니다. 글로벌·워크스페이스 설치는 다른 프로바이더를 사용할 수 있으며, 콘텐츠 기반 중복 제거가 차이나는 프로바이더별 워크스페이스 사본을 유지합니다.

### Mixed 패턴 (Claude 작성, GPT-5.6 리뷰)

`--provider=mixed`는 기능별로 나누며, 네 번째 티어 열이 아니다:

- **산출물을 만들거나 변경하는 역할은 Claude 티어를 유지한다.** 오케스트레이션, 아키텍처, 리서치, 인프라, 코딩, 빌드 수정, 리팩터, e2e, 초안 작성, 번역은 기본 Anthropic 설치와 똑같이 실행된다(Opus 5.5 / Sonnet 5.5 / Haiku 5.5).
- **리뷰·감사 역할은 같은 티어의 GPT-5.6 모델에서 실행한다** (`model-policy.js`의 `REVIEW_ROLES`와 `ROLE_MODEL_OVERRIDES`):

| 티어 | 리뷰/감사 역할 | mixed에서의 모델 |
|------|----------------|------------------|
| deep-reasoning | security-reviewer, tech-fidelity-auditor, doc-clarity-reviewer | `gpt-5.6-sol` |
| balanced | code-reviewer, database-reviewer, 전체 언어 리뷰어(python, rust, go, java, kotlin, cpp, typescript, flutter) | `gpt-5.6-terra` |

작성자와 같은 패밀리의 리뷰어는 작성자와 같은 맹점을 공유한다. Kiro 안에서 리뷰어를 GPT-5.6으로 돌리면 그 상관관계가 끊기고, 외부 CLI에는 없는 steering 규칙, 스킬, MCP 서버, 훅도 그대로 쓴다.

두 역할은 의도적으로 Claude에 남긴다. `peer-reviewer`는 판정을 내리지 않고 외부 의견을 조율하며, 이미 Codex를 통해 GPT 쪽 의견을 받는다. `doc-quality-detector`는 초안 작성 전에 입력 문서를 스캔하므로 작성 쪽에 속한다. 새 `*-reviewer` 또는 `*-auditor` 에이전트가 `REVIEW_ROLES`에서 빠지면 테스트가 실패한다.

네이티브 `*-reviewer` 에이전트는 `--review-backend kiro`에서만 설치된다. `claude`나 `cross`를 쓰면 리뷰는 `peer-reviewer`로 가며, 설치기가 그 사실을 안내한다. `tech-fidelity-auditor`는 `*-reviewer`가 아니므로 백엔드와 관계없이 Sol에서 실행된다.

기본 Anthropic 설치와 비교한 비용: balanced 리뷰어는 Sonnet 5.5(1.3x 크레딧)에서 Terra(2.2x)로, Opus 티어 판정 역할은 2.0x에서 Sol(4.4x)로 옮겨간다. 실측 리뷰 과제에서는 Terra @high 가 Sonnet @high 의 약 4배 크레딧이었다. 다른 역할은 Claude 요율을 그대로 유지한다.

`scripts/apply-model-policy.js`는 저장소 소스 자산을 의도적으로 재지정하기 위한 유지 보수 도구로 남아 있습니다. 일반적인 프로바이더 전환이 아닙니다. 소스 검증이 의도적으로 Anthropic 우선 베이스라인을 예상하기 때문입니다.

일관성 검증은 언제든:

```bash
node scripts/validate-models.js   # 또는: npm run validate:models
```

## 모델 식별자 주의사항 (고정 전 필독)

Kiro는 `model` 값을 모델 서비스가 반환하는 ID와 대조한다. **CLI V3에서는 쓸 수 없는 ID가 폴백하지 않는다** — 그 에이전트의 첫 요청이 실패한다. 잘못된 문자열은 에이전트를 조용히 다른 모델로 돌리는 대신 깨뜨린다.

- 하네스는 Kiro의 **점(dot)** 표기를 쓴다: `claude-opus-5.5`, `claude-sonnet-5.5`, `claude-haiku-5.5`.
- Anthropic의 API ID는 **하이픈**을 쓴다: `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-fable-5-2`; Bedrock에서는 Sonnet 5.5와 Haiku 5.5가 `us.`/`eu.`/`global.` inference profile을 통해 호출된다. 이 ID들은 애플리케이션 코드(참조: `claude-api`, `aws-bedrock` 스킬)에 속하지, Kiro 에이전트 파일에는 아니다.
- OpenAI의 Kiro 식별자는 `gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-5.6-luna`(모든 플랜), `gpt-6.2-astra`, `gpt-6-luna`(Enterprise).
- **세션 전용 모델은 핀하지 않는다** — `SESSION_ONLY_MODELS`(Fable 5.2/5.1, GPT-6.2 Astra, GPT-6 Luna, Amazon Ergo, Grok 4.7(2.7x, 200K 토큰 초과 시 5.4x, 500K 컨텍스트, 하네스 미측정)). 정책 식별자와 모든 에이전트 소스가 이 목록을 피하는지 테스트가 확인한다.
- **의존하기 전에 `kiro-cli chat --list-models`(또는 `/model`)로 각 식별자를 확인하라.** 티어를 바꾸려면 `model-policy.js`의 `TIERS`를 고치고 적용기를 다시 실행한다.

## Kiro 가용성

2026-12-14 Kiro 모델 문서와 2026-12-18 `kiro-cli chat --list-models` 확인 기준:

| 모델 | Kiro 상태 | 컨텍스트 / 크레딧 | 하네스 |
|------|----------|------------------|------|
| `claude-opus-5.5` | Active, 모든 유료 플랜 | 1M; 2.0x | deep-reasoning 핀·기본 모델 |
| `claude-sonnet-5.5` | Active | 1M; 1.3x | balanced 핀 |
| `claude-haiku-5.5` | Active(2026-11-04 GA) | 1M; 100K 토큰 이하 0.06x, 초과 0.3x | cost-optimized 핀 |
| GPT-5.6 Sol / Terra / Luna | Active, 모든 플랜 | 1M; 272K 토큰 이하 4.4x / 2.2x / 0.6x, 초과 시 2배 | `openai`·`mixed` 핀 |
| Claude Fable 5.2 | Active, Enterprise + model governance 승인, US 전용 | 1M; 6x | 세션 전용(`fable-mode`) |
| GPT-6.2 Astra | Active, Enterprise 제한 공개 | 1M; 7.2x(272K 초과 14.4x) | 세션 전용(cross-family) |
| GPT-6 Luna | Active, Enterprise 제한 공개 | 1M; 0.2x(272K 초과 0.4x) | 세션 전용 — 배정 안 함 |
| Amazon Ergo | Experimental, Pro 이상 | 1M; 1.2x; effort 설정 없음 | 세션 전용 — 배정 안 함 |
| Claude Opus 4.8 | Active(이전 세대) | 1M; 2.2x | 쓰지 않음 — 서비스 기본 모델이라 `chat.defaultModel` 을 맞춘다 |

Codex 축(`peer-reviewer`·`cross-review.sh`)은 모델을 핀하지 않고 로컬 Codex CLI 기본 모델을 쓴다. Experimental 모델은 바뀔 수 있으니 Kiro 업데이트 후 ID 를 다시 확인하라.

## 훅(Hook) → 티어 가이드

IDE 훅(`.kiro/hooks/*.json`, v1 포맷)은 `askAgent` 프롬프트로 에이전트 액션을 트리거한다. v1 훅 스키마에는 **훅별 모델 필드가 없으므로**, 훅이 트리거한 액션은 현재 세션 모델로 실행된다. 훅 작업 성격에 맞춰 세션 모델을 고른다:

| 훅 | 성격 | 적합 티어 |
|----|------|-----------|
| pre-write-guard | 크기/시크릿/문서 위치 점검 | cost-optimized 또는 balanced |
| git-pipeline-guard | 기본 브랜치 푸시 게이트 | cost-optimized 또는 balanced |

세션 모델과 무관하게 특정 티어에서 돌려야 하는 무거운 리뷰는, 훅 프롬프트에서 세션 모델에 기대지 말고 명명된 에이전트(예: 보안 점검은 `security-reviewer`)에 위임한다.

## OpenAI GPT-5.6 (모든 플랜)

세 GPT-5.6 변형 모두 Kiro에서 선택 가능합니다:

- **Sol** (`gpt-5.6-sol`, 4.4x credits): 가장 어려운 장기 추론, 리팩터, 터미널 워크플로.
- **Terra** (`gpt-5.6-terra`, 2.2x): 일상적 다단계 개발과 균형잡힌 workhorse.
- **Luna** (`gpt-5.6-luna`, 0.6x): 높은 빈도, 속도·크레딧 민감 작업.

세 종 모두 1M 컨텍스트 윈도우를 가지며(272K 토큰을 넘는 요청은 2배 요율) `none`부터 `max`까지 `reasoning.effort`를 지원합니다. Kiro 기본값은 `high`입니다. `--provider=openai`로 설치하세요. 일반적인 워크스페이스 전환에는 소스 정책 적용기를 실행하지 마세요. Enterprise 의 GPT-6.2 Astra·GPT-6 Luna 는 프로필마다 보이지 않을 수 있어 프로바이더 프로필에 넣지 않았다 — 세션에서 고른다.
