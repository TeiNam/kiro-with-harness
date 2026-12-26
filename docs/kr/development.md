# 개발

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
├── skills/                     # 스킬 패키지 (워크로드 태그됨)
├── plugins/
│   ├── catalog.json            # Claude 플러그인 → Kiro 자산 브리지 카탈로그 (SSOT)
│   └── README.md               # 플러그인별 판정과 이식 규칙
├── mcp-configs/                # MCP 서버 설정
├── scripts/                    # 검증 유틸리티 (validate-agents.js, validate-models.js, validate-counts.js) + 모델 실측(eval-models.js)
├── evals/models/               # eval-models.js 픽스처 (리뷰·수리·번역 과제)
├── docs/                       # 가이드 (영어 + 한국어)
└── .kiro/                      # 이 프로젝트의 Kiro 설정
```

## 검사

```bash
npm ci      # 의존성은 테스트에만 필요하다 (fast-check)
npm test    # validate-agents → validate-models → validate-counts → node --test
```

`validate-counts.js` 는 README 와 `docs/` 에 적힌 숫자를 실제 자산과 대조하므로 둘을 함께 고칩니다. 이 저장소의 작업 규칙(두 언어 문서, 버전업, CHANGELOG, IDE·CLI 에이전트 동기화)은 [`repo-conventions.md`](../../.kiro/steering/repo-conventions.md)에 있습니다.

## Ponytail 주입

**Ponytail 주입:** Lazy senior dev 원칙(`rules/common/ponytail.md`)을 이 저장소의 **모든** 에이전트 정의에 무조건 사전 주입합니다 — CLI 에이전트는 `prompt` 필드, IDE 에이전트는 본문 — 설치는 그것을 그대로 복사합니다. 이는 무조건이며, 하네스는 ponytail을 유일한 조직화 원칙으로 유지합니다(상충 논리 없음). 그래서 글로벌 리소스 상속을 끈 상황에서도(`kiro-cli settings chat.disableInheritingDefaultResources true` — 격리된 워크스페이스에 권장) 모든 역할이 이 원칙을 받으며, steering으로만 전달하면 서브에이전트에 닿지 않는 상황이 정확히 그것일 때입니다. 산출물이 전수·정밀·절차인 역할(보안 감시, e2e 커버리지, 리서치 인용)은 주입된 요약본의 review-lens 문장과 "Never lazy about … anything explicitly requested" 조항으로 그 긴장을 스스로 해소합니다 — 정책상 누락된 결과를 보고하지 않고, 명시된 절차는 생략하지 않습니다. 주입은 멱등이며, 어느 역할이 주입되는지 보려면 `node scripts/apply-ponytail.js --list`를 실행하세요(제외 목록은 정책상 비어 있음). 문구를 수정한 뒤 재적용하려면 에이전트 파일을 되돌린 뒤 다시 실행합니다. SSOT는 `scripts/apply-ponytail.js`(`BRIEF`, 의도적으로 빈 `EXEMPT`)이고, `test/ponytail.test.js`가 전면 커버리지와 빈 EXEMPT를 강제합니다.
