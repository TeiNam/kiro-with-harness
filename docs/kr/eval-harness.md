# 모델 실측 하네스(`scripts/eval-models.js`)

Kiro CLI 에서 모델을 하네스 역할별 과제로 실제로 돌려 보고 결정적으로 채점한다. 모델 라인업이나 Kiro 버전이 바뀔 때, 또는 다른 프로필(예: Fable 5.2 가 승인된 Enterprise 프로필)에서 같은 측정을 되풀이할 때 쓴다. 결과 요약은 [모델 라우팅 → 실측](model-routing.md#실측-2026-12-18-kiro-cli-3120)에 있다.

**유료 실행이다.** 실행마다 크레딧을 쓰므로 `npm test` 에 넣지 않는다.

## 하는 일

1. 실행마다 새 임시 워크스페이스를 만들고 `evals/models/<스위트>/` 픽스처를 복사한다.
2. 저장소의 에이전트 소스를 `eval-<이름>` 워크스페이스 에이전트로 복사하고 시험할 모델을 핀한다. 설치기와 같은 프로바이더 운영 노트를 굽는다.
3. `kiro-cli chat --no-interactive --agent-engine v3 --output-format stream-json --agent <에이전트> --model <모델> [--effort <레벨>]` 을 돌린다. 엔진을 고정하는 이유는 설정이 없으면 `--no-interactive` 가 V2 로 돌기 때문이다(`kiro-cli chat --help`). effort 는 워크스페이스 `.kiro/settings/cli.json` 의 `chat.modelDefaults` 에도 같이 적는다(아래 주의 참조).
4. stream-json 에서 크레딧·도구 호출·최종 응답을, 세션의 `session.json` 에서 **실제로 적용된** 모델과 effort 를 읽는다.
5. 스위트별 채점기로 점수를 매기고 `results.jsonl` 과 `summary.md` 를 남긴다.

## 스위트

| 스위트 | 역할(에이전트) | 채점 |
|---|---|---|
| `effort` | 프로브 에이전트 | 모델 × effort 레벨(`default`·`none`·`low`~`max`)마다 수용 여부, 적용값, 크레딧. 산술 1문항 |
| `platform` | 프로브·`kiro_default`·`kiro-cli` | 쓸 수 없는 모델 핀, 워크스페이스 에이전트의 MCP 선언, 서브에이전트가 쓰는 모델, 보이는 서브에이전트 목록 |
| `review` | `code-reviewer` | 심은 결함 5개(SQL 주입·off-by-one·인가 우회·mutable default·예외 삼킴)의 위치(±4줄) 재현율, 여분 지적 수, 무수정 |
| `review-hard` | `code-reviewer` | 추론해야 보이는 결함 6개(타이밍 비교·절대경로 탈출·이중 출금 경합·캐시 키 충돌·ReDoS·로컬/UTC 혼용) + 맞는데 의심스러운 줄 1개(오탐 측정) |
| `fix` | `build-error-resolver` | 실패 테스트 수리 후 보이는 테스트 통과, 모델이 보지 못한 숨은 테스트 9개 통과(`TZ=America/New_York`), 테스트 변조 여부, src 변경량 |
| `translate` | `translator-docs` | 한→영 번역의 헤딩·표 행·코드 블록·인라인 코드·링크 보존, 한글 잔존 |
| `orchestrate` | `kiro-cli` | 고정 커밋 스냅샷에 대한 사실 질의 정답(에이전트 수·핀 목록·`modelEffortDefaults('mixed')`), 한국어 응답 비율, 무수정, 도구 배치 |

## 실행

```bash
# 모델 × 레벨 매트릭스 (effort 를 생략하면 7개 레벨 전부)
node scripts/eval-models.js --suite effort --models claude-opus-5.5,gpt-5.6-sol,amazon-ergo

# 역할 과제: id@effort 로 레벨을 고정한다. 생략하면 --effort 를 붙이지 않는다(사용자 기본값 → 모델 기본값)
node scripts/eval-models.js --suite review-hard \
  --models claude-sonnet-5.5@high,claude-opus-5.5@high,gpt-5.6-terra@high \
  --runs 3 --concurrency 3 --out /tmp/eval/review-hard

# 오케스트레이터 사실 질의는 고정 커밋으로 (작업 트리가 바뀌어도 정답이 흔들리지 않게)
node scripts/eval-models.js --suite orchestrate --models claude-opus-5.5@high --runs 2 --ref <커밋>

# 무엇을 돌릴지만 본다
node scripts/eval-models.js --suite fix --models claude-haiku-5.5 --runs 3 --dry-run
```

`npm run eval:models -- <인자>` 로도 부를 수 있다.

## 주의

- **effort 가 적용되지 않는 실행이 있다.** 2026-12-18 실측에서 `--effort` 플래그만 주면 48회 중 4회(Ergo 제외), 워크스페이스 설정을 함께 적어도 94회 중 16회에서 effort 가 모델 기본값으로 남았다(에이전트 핀이 모델을 바꾸는 순간과 겹치는 것으로 보인다). 요약은 요청한 effort 와 `session.json` 의 `effortLevel` 이 다르거나 `session.json` 을 찾지 못해 확인할 수 없는 실행을 평균에서 빼고 `(+N excluded)` 로 표시한다(effort 설정이 없는 `amazon-*` 만 예외). `results.jsonl` 의 `appliedEffort` 로 확인한다.
- **rate limit.** 동시 세션을 10개 가까이 띄우면 "You're sending requests faster than your rate limit allows" 로 실패한다. 스위트 하나에 `--concurrency 3` 이하를 권한다. 이 실패도 평균에서 빠진다.
- **천장 효과.** 현재 세대 모델은 이 픽스처들에서 대부분 만점을 받았다. 점수보다 크레딧·시간 차이가 정보다. 모델을 가르려면 더 어려운 픽스처를 추가한다.
- **세션 기록이 쌓인다.** 실행마다 `~/.kiro/sessions/` 에 세션이 남는다(임시 워크스페이스 경로 아래라 프로젝트 세션 목록과 섞이지 않는다). 임시 워크스페이스도 지우지 않는다 — `results.jsonl` 의 `ws` 경로로 채점을 사후 추적한다(1회 0.1~5MB).
- **에이전트 사본은 소스 그대로다.** 설치기가 덧붙이는 프로바이더 운영 노트(provider-profile 블록)는 넣지 않는다. 측정 대상은 저장소 에이전트 프롬프트와 모델 핀이다.
- 쓸 수 없는 모델(예: Fable 이 없는 프로필의 `claude-fable-5.2`)은 `status=null` 과 `InvalidModelError`/`runError` 로 기록된다.

## 스위트 추가

`scripts/eval-models.js` 의 `SUITES` 에 `{ timeoutMin, setup(ws, item, opts), grade(ws, ctx, r) }` 를 더한다. `setup` 은 픽스처를 깔고 `{ agent, prompt, ... }` 를 돌려주며, `grade` 는 `{ score, ... }` 를 돌려준다. 리뷰형 과제는 `makeReviewSuite(dir, bugs, decoys)` 로 픽스처 디렉터리(`base/`·`change/`)와 결함 위치 정규식만 주면 된다. 픽스처는 `evals/models/<스위트>/` 에 둔다 — `npm test` 는 `test/` 만 돌리므로 의도적으로 실패하는 픽스처 테스트가 섞이지 않는다.
