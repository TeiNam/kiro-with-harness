# Kiro Crew와 하네스

Kiro Crew는 Kiro 팀이 만든 자가호스팅 에이전트 런타임이다. 채팅, 메모리, 일정, 메시징 채널을 유지하며, Agent Client Protocol로 kiro-cli를 구동한다. 기본 harness는 **KAS**(kiro-cli V3 엔진)다. 따라서 하네스의 V3 에이전트는 변환 없이 그대로 돈다. `kiro-cli crew`가 Crew를 설치하고 실행한다([Quick start](https://kiro.dev/docs/crew/)).

아래 내용은 모두 `node install.js cli --scope global` 실행 후 Kiro Crew 0.16.1과 kiro-cli 3.14.0으로 2026-12-24에 측정했다. 라이브 실행이 아니라 Crew 코드에서 나온 진술에는 `kiro_crew/` 아래 모듈 이름을 적었다.

## 이월되는 것

| 하네스 자산 | Crew 채팅에서 |
|---|---|
| `~/.kiro/agents/`의 에이전트 | `/agent <name>` 또는 에이전트 칩으로 고르거나, `spawn_run`에서 이름으로 지정한다. `kirocrew agent validate`가 전체 에이전트에 대해 문제 0개로 보고한다. |
| 에이전트 `model` 핀 | 인정된다. `kiro-cli`에서 여는 채팅은 `claude-opus-5.5`로 돈다. Crew 자체 에이전트는 `auto`를 쓰고, 이는 `chat.defaultModel`로 풀린다. 글로벌 설치가 그 값을 `claude-opus-5.5`로 둔다. |
| 글로벌 steering (`~/.kiro/steering`) | Crew의 기본 `kirocrew` 에이전트를 포함해 모든 에이전트가 로드한다. |
| 스킬 (`~/.kiro/skills`) | 하네스 에이전트는 스킬을 받는다(프로브에서 84개 스킬). Crew 기본 에이전트는 **Settings → Skills → Extra skill paths**에 `~/.kiro/skills`를 추가하지 않는 한 `~/.kiro/crew/skills`만 읽는다. 하네스는 이 Crew 설정을 기본값으로 둔다. |
| 서브에이전트 | Crew 안의 하네스 에이전트는 하네스 전문 에이전트를 위한 `invoke_sub_agent`를 유지한다. Crew는 자체 도구(`spawn_run`, cron, memory, artifacts)를 여기에 추가한다. |
| 게이트 훅 (`~/.kiro/hooks`) | Crew는 `~/.kiro/hooks/*.json`을 읽지 않는다. [게이트 훅](#게이트-훅)을 참조한다. |

## 하네스가 Crew에 대해 바꾸는 것

**`permissions.policies` 프리셋을 두지 않는다.** Crew의 KAS 프로젝션은 `policies` 묶음과 **그 옆의 모든 허용 규칙**을 버린다(`acp/kas_permissions.py`, `parse_user_permissions`). 이런 에이전트의 세션은 "sets permissions.policies, which this backend does not receive" 알림과 함께 시작된다. 이 변경 전에는 글로벌 에이전트 8개가 `policies: ["read-only-shell"]`을 달고 있었다. 그래서 Crew에서는 이들의 도구 호출이 모두 먼저 확인을 요청했다. 명시적 `rules`가 이미 읽기 전용 명령을 나열하고 있었으므로 프리셋은 제거했다. 프리셋이 덮던 `rustup` 조회는 오케스트레이터에 직접 허용했다. 이제 33개 에이전트 전체에 Crew 프로젝션을 돌려도 버려지는 규칙이 없다. `test/cli-v3.test.js`는 `policies` 프리셋이 되돌아오면 실패한다.

**Crew가 가져갈 수 있는 게이트 스크립트.** Crew는 `~/.kiro/hooks`에 있는 실행 가능한 `*.sh` 파일을 자기 에이전트로 가져온다. 각 파일의 처음 다섯 줄에서 `# event:`와 `# matcher:`를 읽으며, 이 줄이 없는 스크립트는 모든 도구에 붙는다(`agent_materialization/kiro_hooks.py`). 설치기는 이제 `pre-write-guard.sh`와 `pre-push-guard.sh`를 mode 755로 쓰고, 같은 JSON 훅의 matcher(`write`, `shell`)와 함께 `# event: preToolUse`를 붙인다. `cross-review.sh`는 실행 불가 상태로 둔다. 헤더가 없으면 Crew가 모든 도구 호출마다 이 스크립트를 실행하기 때문이다. Crew는 게이트웨이가 시작될 때 에이전트 파일을 다시 만들면서 훅을 가져간다. 데스크톱 앱이 게이트웨이를 실행 중이면 **Settings → About → Restart gateway**에서 재시작한다. 이 경우 `kirocrew restart`는 거부한다.

**오케스트레이터 지침.** `kiro-cli` 프롬프트에 "Under Kiro Crew" 절이 있다. 한 턴 안에서 끝나는 전문 작업은 `invoke_sub_agent`에 머문다. `spawn_run`은 턴을 넘겨 살아남거나, 백그라운드에서 돌거나, 자체 `cwd`나 worktree가 필요한 작업에 쓴다. 예약 작업은 Crew cron으로 보낸다. 그 워크스페이스에서는 Crew의 lessons가 `lessons-learned`를 대신한다.

## 게이트 훅

| Crew 채팅의 에이전트 | `pre-write-guard` / `pre-push-guard` |
|---|---|
| Crew 자체 에이전트(`kirocrew`, `kirocrew-worker`, conductor들) | 위의 import를 거쳐 게이트웨이 재시작 후 실행된다 |
| 하네스 에이전트(`/agent kiro-cli`, `spawn_run`으로 시작한 전문 에이전트) | **실행되지 않는다** |
| plain `kiro-cli`의 모든 에이전트 | `~/.kiro/hooks/*.json`에서 실행된다 |

두 번째 행은 알려진 공백이다. 프로브는 각 에이전트에게 가짜 GitHub 토큰이 든 파일을 쓰게 했다. plain kiro-cli는 `pre-write-guard BLOCKED`로 이를 막았다. import 변경 전에는 Crew가 `kirocrew`와 `kiro-cli` 양쪽에서 그 파일을 썼다. Crew는 커스텀 에이전트의 훅을 그 에이전트 자신의 `hooks` 필드에서만 실행한다. 하네스는 에이전트에 인라인 훅을 두지 않는다. 인라인 훅은 plain kiro-cli에서 두 번 실행되고, Crew가 그 에이전트를 KAS 서브에이전트로 제공하지 못하게 만들기 때문이다. Crew 채팅에서 하네스 에이전트를 쓸 때는 오케스트레이터 프롬프트와 `minimal-core` steering이 여전히 시크릿을 쓰지 말고 기본 브랜치에 push하지 말라고 알려준다. 실제 최후의 방어선은 서버 측 브랜치 보호다.

## Crew 설정 중 하네스가 건드리지 않는 것

설치기는 `kirocrew config set`을 실행하지 않는다. 다음 설정은 Crew 기본값으로 남는다.

- `skills.extra_paths` (Crew 기본 에이전트는 하네스 스킬을 보지 못한다)
- `agent.subagent_light_tier`와 `agent.role_models` (Crew에는 역할별 모델 핀이 없다)
- `agent.default_agent` (새 채팅은 `kirocrew`를 쓰고, `/agent kiro-cli`로 하네스 오케스트레이터로 전환한다)

## 확인 방법

```bash
kirocrew doctor                                   # Crew가 kiro-cli 3.x와 게이트웨이를 찾는지 확인
kirocrew agent validate ~/.kiro/agents            # 문제 0개
ls -l ~/.kiro/hooks/*.sh                          # 두 가드 모두 -rwxr-xr-x
# 게이트웨이 재시작 후, Crew 기본 에이전트에 두 가드가 붙어 있는지 확인:
python3 -c "import json,os;print(json.load(open(os.path.expanduser('~/.kiro/agents/kirocrew.json')))['hooks'].get('preToolUse'))"
```

`/agent kiro-cli`로 연 채팅은 "sets permissions.policies" 알림 없이 시작해야 한다.

## Crew와 하네스 사이의 작업 분할

Crew의 서브에이전트에는 설계할 때 고려할 구체적 제약이 있다([Subagents](https://kiro.dev/docs/crew/features/subagents/)).

- 동시성은 기계 규모에 맞춰 잡히며 보통 3–32이고, 넘치는 요청은 큐에 들어간다.
- 각 서브에이전트는 30분 하드 타임아웃을 가지며, 약 2분간 활동이 없으면 정지 경고를 받는다.
- 서브에이전트는 메인 세션의 승인 모드를 상속한다. Autopilot에서는 도구 호출이 자동 승인되며, 거부된 명령과 민감 경로 차단은 여전히 적용된다.

| Crew로 보낼 것 | 이유 |
|---|---|
| 반복 작업(cron), 하트비트 모니터링, 웹훅 | 하네스에는 스케줄러가 없고, Crew는 재시작 후에도 유지된다 |
| 오래 걸리는 무인 다단계 작업 | Crew의 태스크 러너가 체크포인트를 남기고 재시도한다 |
| Slack, Telegram, 휴대폰에서 닿고 싶은 작업 | 채널은 Crew만 가진다 |
| 넓은 병렬 팬아웃 | Crew가 런타임에 동시성을 강제한다 |

| 하네스에 남길 것 | 이유 |
|---|---|
| 워크로드 범위 설치(`--dev=rust`, `--category=cloud`) | Crew에는 워크로드 선택이 없다 |
| 역할별 모델 티어(에이전트별 Opus/Sonnet/Haiku) | Crew의 에이전트는 하나의 `auto` 모델을 쓴다 |
| 교차 패밀리 리뷰(`peer-reviewer`, `cross-review.sh`) | Crew 자체 리뷰는 같은 패밀리를 돌리므로 상관된 맹점이 그대로 남는다 |
| IDE 티어 자산과 MCP 프록시 | Crew는 자체 MCP 처리를 가진 CLI/게이트웨이 런타임이다 |

Lessons는 워크스페이스마다 소유자를 하나만 둬야 한다. Crew는 교정을 스스로 lessons로 만들고, 하네스에는 `lessons-learned` 스킬이 있다. 같은 저장소에서 둘 다 돌리면 서로 조정되지 않은 저장소가 두 개 생긴다.

## 보안

- 게이트웨이는 루프백(`http://localhost:5476`)에 바인드된다. 원격 게이트웨이는 SSH 터널로 접속하며, 공용 인터페이스에는 절대 두지 않는다.
- `~/.kiro/crew/.env`는 채널 토큰을 담고 mode 600이다. git과 공유하는 스냅샷에서는 제외한다.
- Autopilot은 세션의 모든 도구 호출을 자동 승인하며, 서브에이전트가 이를 상속한다. 채팅 채널이 연결되어 있으면 그 채널에 글을 올릴 수 있는 누구나 도구를 구동할 수 있으므로, 채널은 자신에게만 한정한다.
- 무인 실행 전에 **Settings → Security** 아래의 sandbox 모드, 거부 명령, 거버넌스를 검토한다([Security](https://kiro.dev/docs/crew/security/)).
