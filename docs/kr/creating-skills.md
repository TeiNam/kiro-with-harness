# 커스텀 스킬(Skill) 만들기

스킬(Skill)은 Kiro에 작업별 절차와 참고 자료를 제공하는 Agent Skills 표준 패키지입니다. 세션을 시작할 때는 이름과 설명만 카탈로그에 실리고, 요청이 설명과 맞을 때 본문을 불러옵니다(progressive). 이 가이드에서는 새로운 스킬을 만들고 하네스(Harness)에 등록하는 방법을 다룹니다.

## 스킬 구조

```
skills/
└── my-skill/
    ├── SKILL.md          # 필수: 메인 스킬 파일
    └── sub-topic.md      # 선택: SKILL.md 가 링크하는 참고 파일
```

최소 요구 사항은 `skills/` 하위의 이름이 지정된 디렉토리에 단일 `SKILL.md` 파일을 두는 것입니다. 디렉터리 이름과 frontmatter 의 `name` 은 같아야 합니다(Agent Skills 규격).

## SKILL.md 형식

```markdown
---
name: my-skill
description: >
  스킬이 하는 일 + 언제 쓰는지(트리거). Kiro 는 이 설명을 요청과 대조해 스킬을 고른다.
origin: custom
workloads: [cloud]      # 워크로드 키 한 개 이상; [core]는 모든 설치에 포함
---

# 스킬 이름

## 사용 시점

- 시나리오 1
- 시나리오 2

## 가이드라인

절차, 체크리스트, 코드 예제 등.
```

SKILL.md 는 500줄 이하로 유지하고, 그보다 크면 참고 파일로 나눠 SKILL.md 에서 한 단계 링크로 가리킵니다(Anthropic 스킬 작성 규칙). `fastapi-backend-best-practices`·`vite-patterns` 가 예시입니다.

**무엇을 스킬로 만들지.** 5.5 세대 모델이 이미 아는 일반론(언어 관용구, REST 설계 원칙 같은 것)은 스킬로 만들지 않습니다 — v5.0.0 에서 그런 스킬 72개를 걷어 냈습니다. 하네스나 팀의 관례, 위험한 작업의 승인·롤백 절차, 버전에 민감한 사실처럼 모델이 스스로 알 수 없는 것을 담습니다.

## 스킬 등록

스킬은 `workloads:` frontmatter로 선택됩니다 — **편집할 매니페스트가 없습니다**.

- 설치기는 스킬의 `workloads:`가 활성 워크로드(`--workload ...`)와 교집합일 때 선택합니다. `core`는 항상 설치됩니다.
- 유효한 워크로드 키: [설치 가이드](profile-guide.md#카테고리)의 카테고리 표 참고 (python, rust, …, cloud, frontend, mongodb, dynamodb, writing, ai-agent, …).
- frontmatter가 없으면 `scripts/lib/tag-assets.js` 휴리스틱이 추정 분류로 폴백하지만, 명시적 태그가 권장됩니다. 일괄 재태깅은 `node scripts/lib/tag-assets.js`.
- **CLI 티어**는 스킬 디렉터리를 `~/.kiro/skills/<name>/` 에, **IDE 티어**는 워크스페이스 `.kiro/skills/<name>/` 에 참고 파일까지 그대로 배치합니다. 둘 다 `/스킬명` 슬래시로 직접 부를 수 있습니다.

### 설치 및 확인

```bash
node install.js ide --workload cloud --dry-run   # 어떤 스킬이 선택되는지 미리보기
node install.js ide --workload cloud             # 설치
```

## 모범 사례

- 개념당 하나의 스킬 (서로 다른 프레임워크를 한 스킬에 섞지 마세요)
- 추상적인 가이드라인만이 아닌 구체적인 코드 예제를 포함하세요
- 해당되는 경우 체크리스트를 추가하세요
- 가능한 한 언어에 구애받지 않게 작성하거나, 대상 언어를 명확히 명시하세요
- 빠른 참조 매핑에는 테이블을 사용하세요
- 설명에 트리거를 앞쪽에 적으세요 — 작은 모델일수록 설명 첫 문장으로 고릅니다
- Kiro 채팅에서 `/스킬명` 으로 불러 유용한 컨텍스트를 제공하는지 테스트하세요
