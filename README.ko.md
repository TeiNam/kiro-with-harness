<div align="center">

# Kiro Harness

**Kiro 가 우리 팀 방식대로 일하게 만드는 에이전트, 스킬, 안전 훅 모음**

[![Version](https://img.shields.io/github/package-json/v/TeiNam/kiro-with-harness?label=version)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Works with](https://img.shields.io/badge/works%20with-Kiro%20CLI%20V3%20%7C%20Kiro%20IDE%201.0-9046FF)](#quick-start)

![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-5FA04E?logo=nodedotjs&logoColor=white)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/teinam)

[Quick Start](#quick-start) · [동작 방식](#동작-방식) · [설치 가이드](docs/kr/profile-guide.md) · [스킬 카탈로그](docs/kr/skill-catalog.md) · [변경 이력](CHANGELOG.md)

[English](README.md) · **한국어** · [日本語](README.ja.md)

<img src="docs/assets/demo.gif" alt="빈 프로젝트에서 프론트엔드 옵션으로 설치기를 실행하면 파일 42개를 쓴다. 이어서 설치된 에이전트, 훅, 스킬 목록이 나오고, 상태 명령이 설치본이 최신이라고 알려 준다." width="800">

</div>

Kiro 는 AWS 의 AI IDE 이자 명령줄 에이전트다. 하지만 처음에는 내 기술 스택도, git 규칙도, 어떤 일에 어떤 모델이
맞는지도 모른다. Kiro Harness 는 미리 만들어 둔 에이전트, 스킬, 규칙, 훅을 `.kiro` 에 설치한다. 이런 설정을 직접 쓰고
관리하지 않아도 된다.

## 무엇이 좋은가

- **하는 일에 필요한 것만 설치한다.** 프론트엔드, Python, AWS, 데이터, 글쓰기 등을 고르면 된다. 저장소의 [`skills/`](skills/) 에 있는 스킬 패키지 38개 중 맞는 것만 복사한다.
- **큰 작업은 전문 에이전트가 나눠 맡는다.** Kiro CLI 에서는 오케스트레이터가 작은 수정을 직접 하고, 조사, 설계, 코드 정리, 번역은 전담 에이전트에게 맡긴다. 가능하면 동시에 진행한다.
- **시크릿과 `main` 직접 푸시를 막는다.** 훅 두 개가 파일 쓰기와 `git push` 를 매번 검사하고, 문제가 있으면 실행 전에 차단한다.
- **다른 AI 가 코드를 리뷰한다.** `peer-reviewer` 가 Claude Code 에게, 또는 Claude Code 와 Codex 모두에게 의견을 묻는다.
- **비싼 모델은 어려운 일에만 쓴다.** 에이전트마다 역할에 따라 Claude Opus, Sonnet, Haiku 5.5 를 배정한다. 옵션 하나로 GPT-5.6 으로 바꾸거나, Claude 가 쓰고 GPT-5.6 이 리뷰하게 할 수 있다.

## Quick Start

[Node.js](https://nodejs.org/) 22.12 이상, `bash`, `python3`, [Kiro](https://kiro.dev/)(V3 엔진을 쓰는 CLI 또는 IDE 1.0)가 필요하다.

> [!WARNING]
> 설치기는 이름이 같은 파일을 백업 없이 덮어쓴다. `.kiro/settings/mcp.json` 만은 합치므로 직접 추가한 MCP 서버가 남는다. 먼저 `.kiro` 디렉터리를 복사해 두고 `--dry-run` 목록을 확인한다.

Kiro CLI 는 `~/.kiro` 에 설치한다.

```bash
git clone https://github.com/TeiNam/kiro-with-harness.git
cd kiro-with-harness
node install.js cli --dev=frontend --dry-run    # 파일 목록만 보여 주고 쓰지 않는다
node install.js cli --dev=frontend
kiro-cli settings chat.agentEngine v3
kiro-cli chat
```

설치가 끝나면 `Done.` 과 함께 쓴 파일 수가 나온다. 설치기가 `kiro-cli` 오케스트레이터를 기본 에이전트로 지정하고 기본
모델도 설정하므로, 다음 채팅부터 바로 하네스로 시작한다.

<details>
<summary><b>Kiro IDE</b></summary>

내 프로젝트 폴더에서 설치기를 실행한다. 그 프로젝트의 `.kiro` 디렉터리에 설치된다.

```bash
cd /path/to/your-project
node /path/to/kiro-with-harness/install.js ide --dev=frontend
```

IDE 에는 오케스트레이터를 뺀 같은 에이전트와, 고른 언어마다의 규칙이 들어간다.

</details>

업데이트하려면 `git pull` 한 뒤 같은 설치 명령을 다시 실행한다. 제거 명령은 없지만 설치한 파일이 모두 기록되며,
설치 가이드에 [그 파일을 지우는 스크립트](docs/kr/profile-guide.md#기존-파일-업데이트-제거)가 있다.

## 동작 방식

<img src="docs/assets/workflow.ko.svg" alt="사용자가 설치기를 실행해 하는 일을 고르면 Kiro 가 에이전트, 규칙, 스킬을 읽는다. 사용자가 변경을 요청하면 오케스트레이터가 직접 하거나 위임한다. 훅이 쓰기마다 시크릿과 크기를 검사해 문제가 있으면 막는다. 다른 모델이 의견을 내고, 고칠 것은 오케스트레이터로 돌아간다. 사용자가 요청하면 브랜치를 푸시한다. 두 번째 훅이 기본 브랜치로 가는 푸시를 막는다. PR 은 사용자가 머지한다." width="800">

Kiro CLI 기준의 흐름이다. 훅은 매번 돌지만, 리뷰는 요청하거나 오케스트레이터가 필요하다고 판단할 때만 돈다. 훅은 실수를
잡는 장치라 우회할 수 있으므로, GitHub 에서도 기본 브랜치를 보호한다. Kiro Crew 를 쓴다면
[그 안에서 돌지 않는 훅](docs/kr/crew-integration.md)을 확인한다.

## 설치할 것 고르기

| 하는 일 | 옵션 |
|---|---|
| React, TypeScript, Vite | `--dev=frontend` |
| Python(FastAPI), Rust | `--dev=python`, `--dev=rust` |
| AWS 인프라와 비용 | `--category=cloud` |
| LLM 앱과 에이전트 | `--category=ai` |
| MongoDB, DynamoDB, 데이터 분석 | `--category=data` |
| 기술 리포트와 그 밖의 글쓰기 | `--research=report`, `--category=writing` |

실행할 때마다 이전 선택을 교체하므로, 필요한 것을 한 명령에 모두 적는다. 전체 옵션은 `node install.js --list` 로 본다.
아래 두 옵션은 에이전트가 일하는 방식을 바꾼다.

| 옵션 | 효과 |
|---|---|
| `--review-backend=kiro` | Kiro 안에서 리뷰한다. Claude Code 가 없으면 이것을 고른다. `cross` 는 Claude Code 와 Codex 를 함께 쓴다 |
| `--provider=openai` 또는 `mixed` | 에이전트를 GPT-5.6 으로 돌리거나, Claude 가 쓰고 GPT-5.6 이 리뷰한다(`mixed` 는 `--review-backend=kiro` 가 필요하다) |

> [!NOTE]
> 만든 사람이 한국어로 작업한다. 대화형 설치기와 일부 메시지는 한국어로 나오고, 오케스트레이터는 다른 언어를 요청하지 않으면 한국어로 답한다.

## 문서

- [설치 가이드](docs/kr/profile-guide.md): 모든 옵션, 설치되는 항목, 업데이트와 제거, MCP 서버
- [스킬 카탈로그](docs/kr/skill-catalog.md)와 [스킬 만들기](docs/kr/creating-skills.md)
- [모델 라우팅](docs/kr/model-routing.md): 에이전트별 모델과 실측 결과([측정 방법](docs/kr/eval-harness.md))
- [훅](docs/kr/hook-reference.md), [MCP 서버](docs/kr/mcp-reference.md), [플러그인](plugins/README.md)
- [Kiro 버전 호환성](docs/kr/kiro-compatibility.md), [Agent Focus Mode](docs/kr/agent-focus-mode.md), [Kiro Crew](docs/kr/crew-integration.md)
- [Claude Code 와 Kiro 비교](docs/kr/claude-vs-kiro.md), [Claude Code 에서 옮겨 오기](docs/kr/migration-from-claude.md), [프롬프트 템플릿](docs/kr/prompt-templates.md)

## 기여

공개 미러 저장소라 PR 은 받지 않는다. 버그와 제안은 [Issues](https://github.com/TeiNam/kiro-with-harness/issues)에 남기면 된다.
포크해서 고친다면 [개발](docs/kr/development.md)을 참고한다.

## 라이선스

[MIT](LICENSE). 누구나 쓰고, 고치고, 배포해도 된다. MIT 는 이 저장소가 직접 만든 부분에만 적용된다.
많은 스킬과 에이전트가 [ECC](https://github.com/affaan-m/ECC)에서 출발했고, 일부는
[im-not-ai](https://github.com/epoko77-ai/im-not-ai), [ponytail](https://github.com/DietrichGebert/ponytail),
[frontend-slides](https://github.com/zarazhangrui/frontend-slides)에서 가져왔다. 각각의 라이선스는
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)(영어)에 있다.
