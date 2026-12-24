# AGENTS.md — 에이전트 협업 규약 (concise)

이 문서는 하네스의 위임(delegation)과 모델 정책을 요약한 저장소 문서다. 설치기는 이 파일을 steering 으로 넣지 않는다 — 같은 규약이 오케스트레이터(`agents/cli/global/kiro-cli.json`) 프롬프트에 있고, 커스텀 에이전트는 `~/.kiro/steering` 을 기본 리소스로 상속해 두 번 실리기 때문이다. 응답 언어·코딩 스타일·보안 규칙 등 다른 steering 이 정의하는 정책은 재정의하지 않는다.

## 위임(Delegation) 규약

- 오케스트레이터(`kiro-cli`)는 리서치·설계 분석처럼 범위가 정해진 일을 격리 컨텍스트 서브에이전트에 위임해 메인 컨텍스트를 가볍게 유지한다. 좁고 명확한 단건 조회와 코드베이스 탐색은 직접 처리한다(1M 컨텍스트).
- V3 의 커스텀 오케스트레이터는 **커스텀 에이전트에만** 위임할 수 있다. 내장 서브에이전트(`general-task-execution`·`introspect`·`validation`)는 내장 `kiro_default` 에만 노출된다(2026-12-18 실측). 서브에이전트는 세션 모델과 무관하게 **자기에게 핀된 모델**로 돈다.
- 독립 작업은 DAG로 모델링하고, `depends_on` 의존이 없는 스테이지는 한 응답에서 연달아 위임한다(V3 는 연속된 `invoke_sub_agent` 를 동시에 돌린다).
- 인프라(AWS·Terraform·K8s) 변경은 `devops` 에이전트로 위임한다 — 조회는 직접, 변경은 plan/diff → 승인 → apply 게이트를 거친다.
- 각 위임 산출물은 검증 후 수렴(verify-then-converge): 결과를 합치기 전에 정확성을 확인한 뒤에만 수렴 결과를 사용자에게 제시한다.
- 교차 모델 리뷰·설계 토론·독립 교차 점검이 필요하면 `peer-reviewer`(터미널 `claude -p` + `codex`) 에이전트를 사용한다. 판단 기준은 아래 "cross-family 핸드오프".
- Kiro CLI V3 는 서브에이전트의 도구 호출을 **부모 세션 권한으로도** 검사하고 더 엄격한 쪽을 따른다. 위임 흐름에서 묻지 않을 읽기 전용 허용(웹 리서치·devops 읽기 MCP·`codex review --uncommitted`/`--base`·고정 경로의 `cross-review.sh`)은 오케스트레이터 `permissions` 에 모아 둔다. 쓰기·뮤테이션·쓰기 가능 에이전트 시작, 그리고 임의 프롬프트·플래그를 받는 `claude`/`codex exec` 직접 호출은 사용자 확인을 거친다.
- Kiro Crew 안에서는 턴 안에 끝나는 전문가 위임은 `invoke_sub_agent`, 턴을 넘기는 일·백그라운드·별도 `cwd` 가 필요한 일은 `spawn_run`, 반복 작업은 Crew cron 에 둔다. Crew 는 `~/.kiro/hooks/*.json` 을 읽지 않아 하네스 에이전트에는 게이트 훅이 돌지 않는다(`docs/kr/crew-integration.md`).

## 모델 정책 요약 (3-티어, 프로바이더 독립 — 핀하는 천장은 Opus 5.5)

역할을 능력 티어에 매핑하고, 티어를 모델 식별자에 매핑한다. 단일 출처는 `scripts/lib/model-policy.js`이며, 자세한 배정·전환·실측은 `docs/kr/model-routing.md`를 참조한다.

- `claude-opus-5.5` (deep-reasoning) — 오케스트레이션·아키텍처·보안·근본 원인 분석·리서치 종합·장기 자율 실행, 그리고 답의 형태가 열린 판정(kiro-cli, architect, security-reviewer, deep-researcher, devops, peer-reviewer, tech-fidelity-auditor, doc-clarity-reviewer). 기본 모델(`chat.defaultModel`)도 이 모델이다 — 핀이 없는 에이전트가 이전 세대 서비스 기본값으로 떨어지지 않게 설치기가 맞춘다.
- `claude-sonnet-5.5` (balanced, 기본 티어) — 코드/언어 리뷰·빌드 오류 해결·리팩터·e2e·문서 등 코딩 주력. 명시되지 않은 역할은 이 티어로 떨어진다.
- `claude-haiku-5.5` (cost-optimized) — 번역·글쓰기·분류 등 비용 최적화 작업. 요청이 100K 토큰을 넘으면 요율이 0.06x → 0.3x 로 5배가 되므로 작업을 100K 아래로 쪼갠다.

**세션 전용 모델은 핀하지 않는다.** Fable 5.2(승인된 Enterprise 프로필 전용, 6x), GPT-6.2 Astra·GPT-6 Luna(Enterprise 제한 공개), Amazon Ergo(Experimental), Grok 4.7(2.7x, 하네스 실측 없음)은 프로필마다 보이지 않을 수 있고, V3 는 쓸 수 없는 모델로 핀된 에이전트의 요청을 폴백 없이 실패시킨다(실측). 목록은 `SESSION_ONLY_MODELS`.

### 더 깊은 추론이 필요할 때 — 안 → 위 → 옆

1. **안 — effort 를 올린다.** 기본은 Opus·Sonnet `high`, Haiku `medium` 이다. 2026-12-18 실측에서 `max` 는 `high` 와 같은 결과에 크레딧 5~17배·시간 7~22배를 썼다(리뷰 과제, `scripts/eval-models.js`). 그래서 기본으로 두지 않고 필요한 세션에서 `/effort xhigh` → `max` 로 올린다. `low` 는 어디에도 쓰지 않는다 — 5.5 공식 지침상 긴 에이전트 프롬프트에서 검색·검사를 건너뛴다.

   ```bash
   kiro-cli settings chat.modelDefaults '{"claude-opus-5.5":{"output_config":{"effort":"high"}},"claude-sonnet-5.5":{"output_config":{"effort":"high"}},"claude-haiku-5.5":{"output_config":{"effort":"medium"}}}'
   ```

   Kiro 는 effort 를 에이전트가 아니라 **모델 단위**로 적용하고, `chat.modelDefaults` 는 객체를 통째로 교체하므로 모델을 한 명령에 함께 넣는다.
2. **위 — Fable 5.2 세션.** 관리자가 승인한 프로필에서만, 새 세션(`kiro-cli chat --model claude-fable-5.2`)으로 연다. 역할(난제 단독 해결·오케스트레이션 마스터·최종 판정 1콜)과 운영 규칙은 `fable-mode` 스킬.
3. **옆 — cross-family.** 같은 패밀리를 다시 프롬프트해서는 상관된 blind spot을 끊을 수 없다. Kiro 안의 다른 패밀리 세션(이 세션이 Claude 면 `gpt-5.6-sol`·Enterprise 의 `gpt-6.2-astra`, GPT 면 `claude-opus-5.5`)은 steering·skills·MCP 를 그대로 가진 다른 패밀리 시각이고, `peer-reviewer`·`bash .kiro/hooks/cross-review.sh`(Codex·Claude Code)는 하네스 밖의 완전히 독립된 의견이다.

### cross-family 핸드오프

| 다른 패밀리로 보낼 것 | 이유 |
|---|---|
| 우리가 쓴 코드의 적대적 리뷰 | 같은 패밀리는 blind spot이 상관돼 있다. 패밀리 교체만이 그 상관을 끊는다 |
| 두 번의 시도가 갈렸을 때 tie-break | 세 번째 같은-패밀리 의견은 앞의 둘과 상관된다 |
| 대규모 기계적 편집(rename·codemod) | 천장 티어의 컨텍스트를 아낀다. diff는 사후 검증 |
| 루프에 빠졌을 때의 두 번째 진단 | 막힌 모델을 다시 프롬프트하는 것보다 낫다 |

| 외부 CLI 대신 하네스 안에 남길 것 | 이유 |
|---|---|
| steering rules·skills·워크로드 태그·프로젝트 관례가 필요한 일 | 외부 CLI는 이 전부를 cold로 시작한다 — 다른 패밀리가 필요하면 Kiro 안의 다른 패밀리 세션을 쓴다 |
| 도구 오케스트레이션(MCP·훅·서브에이전트 DAG) | |
| 한국어 산출물 | |

**철칙: 외부 패밀리를 유일한 독자로 두지 않는다.** 그쪽만 지적한 것은 코드로 확인해야 하고, 두 패밀리가 독립적으로 잡은 것이 고신뢰 항목이다. Codex 축은 모델을 핀하지 않고 로컬 Codex CLI 기본 모델을 쓴다. Kiro 의 `/review`(Preview)는 기본 에이전트에서만, Sonnet 5.5 로만 돈다 — Claude 가 쓴 코드에는 same-family 점검이다.

OpenAI GPT-5.6 3종이 모든 플랜에서 선택 가능하다: deep-reasoning→`gpt-5.6-sol`, balanced→`gpt-5.6-terra`, cost-optimized→`gpt-5.6-luna`. 설치 시 `node install.js <cli|ide> --provider=openai`를 쓰면 저장소 소스를 바꾸지 않고 모델 ID, `reasoning.effort` 안내, 운영 노트(1M 컨텍스트, 272K 토큰 초과 요청은 2배 요율)가 함께 적용된다. OpenAI가 주 패밀리면 독립 cross-family 백엔드는 Claude Code이고 Codex는 same-family 보강이다.

**mixed 패턴**(`--provider=mixed`): 산출물을 만드는 역할(오케스트레이터 포함)은 Claude 티어 그대로, 리뷰·판정 역할만 같은 티어의 GPT-5.6 — security-reviewer·tech-fidelity-auditor·doc-clarity-reviewer 는 `gpt-5.6-sol`, code-reviewer·database-reviewer·언어별 리뷰어는 `gpt-5.6-terra`. 작성자와 다른 패밀리가 리뷰하므로 하네스 안의 리뷰도 cross-family 다. 네이티브 리뷰어는 `--review-backend kiro` 에서만 설치된다. 운영 노트는 각 에이전트 **자기 모델의 패밀리**를 따르고, cross-review 는 anthropic 과 같이 Codex 를 먼저 부른다.
