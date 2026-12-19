---
name: fable-mode
description: "Use when the session model is Claude Fable (for example `claude-fable-5.2` on a Kiro Enterprise profile where an administrator approved it): before planning or delegating multi-step work, and when taking over a problem Opus 5.5 could not solve at effort max. Also use on any model when deciding whether to escalate from Opus 5.5 to Fable or sideways to another model family. Sets Fable's roles (solo solver, orchestrator that plans, delegates and judges, one-call final judge), how to reach Fable in Kiro without pinning it to an agent, and the Fable 5.2 operating rules. 트리거: Fable 세션의 계획·위임, \"fable 로 올려\", \"Opus 가 못 풀었어\", 고난이도 단독 작업."
origin: harness (my_harness_for_claude_code fable-mode 의 Kiro 판)
workloads: [core]
---

# Fable Mode — Kiro 에서 Fable 5.2 쓰기

근거: Anthropic 공식 "Prompting Claude Fable 5.2", Kiro 모델 문서(2026-12-14), Kiro CLI 3.12 headless 실측(2026-12-18). 모델 정책 전체는 `docs/kr/model-routing.md`.

## Kiro 에서 알아야 할 사실

- **가용성.** Fable 5.2 는 Kiro Enterprise 조직에서 관리자가 model governance 승인 목록에 넣어야 보인다. US 리전에서만 돌고 크레딧은 **6x** 다(Opus 5.5 는 2.0x — 토큰당 3배). 목록에 없는 프로필에서 `--model claude-fable-5.2` 는 `InvalidModelError` 로 끝난다. 정확한 ID 는 그 프로필의 `/model` 에서 확인한다.
- **에이전트에 핀하지 않는다.** 에이전트 JSON 이 쓸 수 없는 모델을 핀하면 첫 요청이 `runError`("configured to use model …, which is not available")로 실패하고 폴백이 없다(실측). 같은 사용자라도 프로필마다 목록이 다르므로 Fable 은 **세션에서만** 쓴다.
- **`--model` 이 에이전트 핀을 이긴다.** `kiro-cli chat --agent <이름> --model claude-fable-5.2` 는 그 에이전트의 프롬프트·도구·권한을 Fable 로 돌린다(실측: Terra 로 핀된 에이전트가 `--model` 값으로 실행됨).
- **서브에이전트는 자기 핀을 쓴다.** 하네스 에이전트는 전부 티어가 핀돼 있어, Fable 세션에서 위임해도 그 티어 요율로 돈다(실측: Haiku 세션에서 부른 `architect` 가 Opus 요율). 커스텀 오케스트레이터(`kiro-cli`)에는 내장 서브에이전트가 노출되지 않으므로 Fable 요율은 오케스트레이터 자신의 턴에만 붙는다. 내장 `general-task-execution` 은 `kiro_default` 에서만 보이고 세션 모델을 따라간다 — Fable 세션의 `kiro_default` 에서 쓰면 Fable 요율이다.

## Fable 의 역할 세 가지

| 역할 | 언제 | Kiro 에서 여는 방법 |
|------|------|---------------------|
| **난제 해결 (단독)** | Opus 5.5 가 effort `max` 로도 풀지 못한 어렵고 복잡한 문제 | 새 세션: `kiro-cli chat --model claude-fable-5.2`, 또는 `/model` 에서 선택 |
| **오케스트레이션 마스터** | 일이 여러 조각으로 나뉘고 조각마다 맞는 티어가 다를 때 | 같은 방식으로 `kiro-cli` 오케스트레이터를 Fable 로 연다. 실행은 핀된 하네스 에이전트가 맡는다 |
| **최종 판정 1콜** | 되돌릴 수 없는 게이트에서 Opus 판정이 못 미더울 때 | `kiro-cli chat --no-interactive --agent <읽기 전용 판정 에이전트> --model claude-fable-5.2 "<브리프>"` |

**Kiro IDE.** 채팅의 모델 드롭다운에서 Fable 5.2 를 고른다(승인된 프로필에서만 보인다). effort 는 Model 패널의 Effort 슬라이더다. IDE 에도 `--model` 같은 덮어쓰기가 없고 커스텀 에이전트는 자기에게 핀된 모델로 돌므로, "최종 판정 1콜"은 에이전트에 위임하지 말고 새 채팅을 Fable 로 열어 판정 에이전트의 지침과 브리프를 함께 넣는다.

## 올리는 기준과 순서

하네스 기본 effort 는 `high` 다. 먼저 세션에서 `/effort xhigh` → `max` 로 올리고(IDE 는 Effort 슬라이더), `max` 에서도 막히면 다음 단계는 effort 가 아니라 모델이다. 다음 중 하나면 움직인다.

- 같은 문제에서 Opus 가 두 번 실패했거나 같은 자리를 맴돈다(원인 미상 진단, 리뷰를 계속 통과하지 못하는 설계).
- 추론 난도가 높고 오래 걸리는 작업인데, 틀렸을 때 비용이 크다.
- 여러 티어에 걸친 작업을 한 곳에서 계획하고 판정해야 한다.

어디로 갈지:

1. **위 — Fable 5.2.** 프로필에서 승인돼 있을 때만. 새 세션을 열고, 알아낸 것·시도한 것·실패한 이유를 인계 요약으로 넘긴다. 세션 중간에 모델을 바꾸면 프롬프트 캐시가 새로 시작되고, Fable 의 추론 블록은 Fable 5.2 만 읽으므로 내려올 때도 인계 요약을 쓴다.
2. **옆 — 다른 패밀리.** Fable 이 없거나, 같은 패밀리의 상관된 blind spot 이 의심될 때. Kiro 안에서 `gpt-6.2-astra`(Enterprise, 7.2x) 또는 `gpt-5.6-sol`(4.4x) 세션을 열면 steering·skills·MCP 를 그대로 가진 채 다른 패밀리의 시각을 얻는다. 하네스 밖의 독립 의견은 `peer-reviewer`(Codex·Claude Code, cold 시작)다.

## 작업을 받으면: 모드 고르기

| 일의 모양 | 모드 |
|-----------|------|
| 조각들이 서로의 추론에 의존하는 하나의 어려운 문제 (원인 미상 버그, 아키텍처 결정, 증명·분석) | **단독** — 위임하지 않고 직접 푼다 |
| 결과를 명세할 수 있는 독립 조각이 2개 이상, 또는 읽을 범위가 넓다 | **오케스트레이션** |
| 어려운 핵심 하나 + 정해진 실행 여러 개 | **혼합** — 핵심은 직접, 실행은 위임 |
| 도구 호출 한 번이면 끝난다 | 그냥 한다 |

판단이 서지 않으면 스스로 묻는다: "이 조각을 맡을 에이전트에게 완료 기준을 두세 문장으로 적어 줄 수 있는가?" 적을 수 있으면 위임할 조각이고, 적을 수 없으면 아직 직접 생각해야 하는 문제다.

## 공통 운영 규칙 (Fable 5.2 공식 지침)

**effort.** `high` 에서 시작한다(Fable 기본값이고, 이득의 대부분이 여기까지에서 난다). 계획을 주고받는 대화형 작업은 `medium`, 측정된 이득이 있는 가장 어려운 장기 작업만 `xhigh`, `max` 는 시간과 크레딧이 문제가 아닐 때만. 하네스의 Opus·Sonnet `max` 기본값을 Fable 에 그대로 옮기지 않는다. 세션은 `/effort high`, 기본값은 `chat.modelDefaults` 에 `"claude-fable-5.2":{"output_config":{"effort":"high"}}` 를 더한다(객체 전체를 교체하므로 기존 항목과 함께 넣는다). 느리다고 "생각하지 말고 답하라"는 지시를 넣지 않는다 — 듣지 않는다. effort 를 내린다.

**끝까지 한다.** 요청받은 일이 남아 있으면 멈추지 않는다. 남은 일을 나열하고 끝내거나 "계속할까요"로 턴을 넘기지 않는다. 결정이 필요한 항목은 묻되, 그 답과 무관한 부분은 계속한다. 오류·타임아웃·빈 결과·실패한 도구는 먼저 진단하고, 실제 차단이 아니면 지금 가진 권한으로 돌아간다. 누군가 의도적으로 막아 둔 것(손대지 말라고 표시된 파일, 일부러 주지 않은 권한, 게이트 훅)은 그대로 두고, 발견한 것을 말한 뒤 다른 안전한 길을 찾는다.

**승인이 필요한 것은 구체적이다.** 되돌리기 어렵거나 밖으로 나가는 행위만 먼저 확인한다: 파일·데이터·브랜치 삭제, force push, 배포, 인프라 변경(`devops` 경유), 결제, 외부 게시·발송, 전역 설정 변경. 읽기·검색·테스트·빌드·작업 트리 편집·브랜치 생성은 묻지 않는다. 승인이 모호하면("ㅇㅇ", "go") 실행할 행위를 한 줄로 되짚고 진행한다.

**코드의 주인을 확인한다.** 기본은 사용자의 코드다: 요청에 필요한 만큼만 바꾸고, 옆에서 본 문제는 고치지 말고 보고한다. 구조를 맡겼을 때만 중복 통합·관련 수정을 하고, 그때는 작은 변경까지 마지막 보고에 빠짐없이 적는다.

**진행을 알린다.** 시작 전에 무엇을 하려는지 한 줄로 말하고, 도구 호출이 몇 번 이어지면 지금 상황을 한 줄로 알린다.

**보고는 맥락 없는 독자를 위해 쓴다.** 읽는 사람은 도구 호출도, 열어 본 파일도 보지 못했다. 핵심을 첫 몇 문장에 두고, 작업 중에 만든 용어를 쓰지 않는다. 한 것, 발견한 것, 다음에 할 것, 확인하지 못한 것이 마지막 메시지만으로 전해져야 한다.

**쌓인 금지 규칙을 점검한다.** steering·lessons 의 조심 규칙이 일상 작업을 막는데 그 이유가 더는 성립하지 않으면, 조용히 무시하지 말고 범위와 이유가 있는 문장으로 고치자고 제안한다("절대 삭제 금지" → "삭제 전에 승인을 받는다").

## 단독 모드 — Opus 가 못 푼 문제

1. **인계를 먼저 읽는다.** 이전 시도가 무엇을 했고 왜 실패했는지부터 확인한다. 같은 가설을 다시 밟지 않는다.
2. **핵심은 위임하지 않는다.** 원인 찾기·설계 판단은 직접 한다. 위임은 결론만 필요한 넓은 조사(`deep-researcher`)나 원인이 확정된 뒤의 수리 구현(언어별 build-resolver·`refactor-cleaner`)에 한정한다.
3. **가설을 증거로 가른다.** 가장 싸게 반증할 수 있는 가설부터 실제 실행으로 확인한다. 읽기만으로 결론 내리지 않는다.
4. **검증하고 끝낸다.** 실패하던 재현 절차와 프로젝트의 테스트·빌드를 실제로 돌린다. 돌리지 못한 검사는 무엇을 왜 못 돌렸는지 적는다.
5. **독립 검토는 한 번.** 되돌리기 어려운 변경이면 완성된 diff 를 다른 패밀리(`peer-reviewer`, GPT 세션)나 `security-reviewer`·`code-reviewer` 에 한 번 보인다.

## 오케스트레이션 모드 — 계획·위임·판정

1. **계획** — 목표, 조각, 조각 간 의존, 각 조각의 완료 기준, 맡을 에이전트를 정한다. 일이 크면 사용자에게 계획을 먼저 보인다.
2. **위임** — 조각마다 에이전트를 고른다(파이프라인 전체가 아니라 단계별로).

   | 조각 | 맡길 곳 (핀된 티어) |
   |------|---------------------|
   | 출처가 필요한 넓은 조사·종합 | `deep-researcher` (Opus) |
   | 명세가 정해진 구현·빌드 수리·정리 | 언어별 build-resolver·`refactor-cleaner`·`e2e-runner` (Sonnet) |
   | 코드·언어 리뷰 | `code-reviewer`·언어별 reviewer (Sonnet) |
   | 원인 미상 진단, 보안·적대적 리뷰, 설계 검토 | `architect`·`security-reviewer` (Opus) |
   | 번역·문서 동기화 | `translator-docs` (Haiku) |
   | 독립적인 두 번째 의견 | `peer-reviewer` (Codex·Claude Code) |
   | 종합, 조각 간 충돌 해결, 최종 판정 | Fable 이 직접 |

3. **병렬** — 서로 독립인 조각은 한 응답에서 연달아 부른다. V3 는 연속된 서브에이전트 호출을 동시에 돌리고, 대화형 세션은 백그라운드 서브에이전트를 10개까지 둔다. 워크트리 격리·긴 대기가 필요하면 Orca `orchestration` 으로 넘기고 이 세션이 조율자를 맡는다.
4. **판정** — 서브에이전트의 "완료"는 주장이다. 핵심 주장은 코드에서 확인하거나 검사를 직접 돌려 확인한 뒤 받아들인다. 결함이 있으면 무엇이 왜 틀렸는지 구체적으로 돌려보낸다(1회). 두 번 실패한 조각은 직접 가져오거나 옆으로 보낸다.
5. **종합** — 결과를 합치고, 통합 후 검사를 돌리고, 맥락 없는 독자를 위한 보고를 쓴다.

서브에이전트 하나에는 바닥 비용이 있다(프롬프트·steering 을 차갑게 다시 읽는다). 몇 줄 읽으면 끝나는 확인은 직접 한다.

**브리프 양식.** 서브에이전트는 이 대화를 보지 못한다.

```
목표: 무엇을, 왜 (이 조각이 전체에서 맡는 역할)
이미 정해진 것: 확정된 원인·결정·제약 — 다시 따지지 않도록
범위: 건드릴 파일/영역, 건드리지 말 것
완료 기준: 통과해야 할 검사(실행할 명령 포함)
반환: 결론과 file:line 근거, 확인하지 못한 것은 못 했다고 표시
```

**위임하지 않는 경우.** 도구 호출 한 번으로 답이 나올 때, 브리프를 쓰는 것이 직접 하는 것보다 오래 걸릴 때, 조각이 서로의 중간 추론에 의존할 때, 순차 단계라 병렬 이득이 없을 때.

## 최종 판정 1콜

Opus·Sonnet 세션에서 되돌릴 수 없는 게이트(프로덕션 마이그레이션, 보안 승인, 의미 보존 판정)를 지날 때 쓴다. 판정에 필요한 증거를 브리프 파일에 모두 넣고, 읽기 전용 에이전트를 Fable 로 한 번 돌린다.

```bash
kiro-cli chat --no-interactive --agent architect --model claude-fable-5.2 "$(cat brief.md)"
```

`architect` 는 어느 설치에도 들어가는 읽기 전용 판정 에이전트다. `--review-backend kiro` 로 설치했다면 보안 게이트는 `security-reviewer` 로 바꾼다(다른 백엔드에서는 설치되지 않는다).

파이프라인 전체를 Fable 로 올리지 않는다. 판정 1콜을 받는 쪽이면 leaf 다 — 서브에이전트를 만들지 않고 단독 모드 규칙만 적용한다.
