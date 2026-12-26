<div align="center">

# Kiro Harness

**Agents, skills, and safety hooks that make Kiro work like your team does**

[![Version](https://img.shields.io/github/package-json/v/TeiNam/kiro-with-harness?label=version)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Works with](https://img.shields.io/badge/works%20with-Kiro%20CLI%20V3%20%7C%20Kiro%20IDE%201.0-9046FF)](#quick-start)

![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-5FA04E?logo=nodedotjs&logoColor=white)

[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20A%20Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/teinam)

[Quick Start](#quick-start) · [How it works](#how-it-works) · [Installation guide](docs/en/profile-guide.md) · [Skill catalog](docs/en/skill-catalog.md) · [Changelog](CHANGELOG.md)

**English** · [한국어](README.ko.md) · [日本語](README.ja.md)

<img src="docs/assets/demo.gif" alt="A terminal runs the installer with the frontend option in an empty project. It writes 42 files, then a listing shows the installed agents, hooks, and skills, and the status command reports that the install is up to date." width="800">

</div>

Kiro is AWS's AI IDE and command-line agent. Out of the box it does not know your stack, your git rules, or which
model fits which job. Kiro Harness installs a ready-made set of agents, skills, rules, and hooks into `.kiro`, so you do
not have to write and maintain them yourself.

## Why use it

- **You get only what your work needs.** Pick frontend, Python, AWS, data, writing, and more. The repository has 38 skill packages under [`skills/`](skills/), and the installer copies the ones that match.
- **Big tasks are split among specialists.** In Kiro CLI, an orchestrator does small edits itself and hands research, architecture, code cleanup, and translation to dedicated agents, in parallel when it can.
- **Secrets and direct pushes to `main` get stopped.** Two hooks check each file write and each `git push`, and block the call before it runs.
- **Another AI reviews the code.** `peer-reviewer` asks Claude Code for a second opinion, or Claude Code and Codex together.
- **Expensive models do only the hard parts.** Each agent is assigned Claude Opus, Sonnet, or Haiku 5.5 by role. One flag switches to GPT-5.6, or has Claude write and GPT-5.6 review.

## Quick Start

You need [Node.js](https://nodejs.org/) 22.12+, `bash`, `python3`, and [Kiro](https://kiro.dev/) (CLI with the V3 engine, or IDE 1.0).

> [!WARNING]
> The installer overwrites files that have the same name, without a backup. Only `.kiro/settings/mcp.json` is merged, so MCP servers you added stay. Copy your `.kiro` directory first, and look at the `--dry-run` list.

For Kiro CLI, install into `~/.kiro`:

```bash
git clone https://github.com/TeiNam/kiro-with-harness.git
cd kiro-with-harness
node install.js cli --dev=frontend --dry-run    # list the files, write nothing
node install.js cli --dev=frontend
kiro-cli settings chat.agentEngine v3
kiro-cli chat
```

The installer ends with `Done.` and the number of files it wrote. It also makes the `kiro-cli` orchestrator your
default agent and sets your default model, so the next chat starts with the harness.

<details>
<summary><b>Kiro IDE</b></summary>

Run the installer from your project. It writes to the `.kiro` directory of that project.

```bash
cd /path/to/your-project
node /path/to/kiro-with-harness/install.js ide --dev=frontend
```

The IDE gets the same agents without the orchestrator, plus rules for each language you selected.

</details>

To update, run `git pull` and repeat the same install command. There is no uninstall command, but every installed file
is recorded, and the guide has [a script that removes them](docs/en/profile-guide.md#existing-files-updates-and-removal).

## How it works

<img src="docs/assets/workflow.en.svg" alt="You run the installer and pick your work, and Kiro loads the agents, rules, and skills. You ask for a change. The orchestrator does it or delegates it. A hook checks each write for secrets and size and stops it if there is a problem. Another model gives a second opinion, and fixes go back to the orchestrator. When you ask, Kiro pushes the branch. A second hook stops a push to the default branch. You merge the pull request." width="800">

This is the Kiro CLI flow. The hooks run every time, but the review runs only when you ask or the orchestrator decides to.
The hooks catch mistakes and can be bypassed, so also protect your default branch on GitHub. If you use Kiro Crew, read
[which hooks do not run there](docs/en/crew-integration.md).

## Choose what to install

| Your work | Option |
|---|---|
| React, TypeScript, Vite | `--dev=frontend` |
| Python with FastAPI, or Rust | `--dev=python`, `--dev=rust` |
| AWS infrastructure and cost | `--category=cloud` |
| LLM apps and agents | `--category=ai` |
| MongoDB, DynamoDB, data analysis | `--category=data` |
| Technical reports and other writing | `--research=report`, `--category=writing` |

List everything you want in one command, because each run replaces the previous selection. `node install.js --list` shows
every option. These two change how the agents work:

| Option | Effect |
|---|---|
| `--review-backend=kiro` | Reviews run inside Kiro. Choose this if you do not have Claude Code. `cross` uses Claude Code and Codex |
| `--provider=openai` or `mixed` | Agents run on GPT-5.6, or Claude writes and GPT-5.6 reviews (`mixed` needs `--review-backend=kiro`) |

> [!NOTE]
> The author works in Korean. The interactive installer and some messages are in Korean, and the orchestrator answers in Korean unless you ask for another language. Tell it "Answer in English" at the start.

## Documentation

- [Installation guide](docs/en/profile-guide.md): every option, what gets installed, updates and removal, MCP servers
- [Skill catalog](docs/en/skill-catalog.md) and [creating skills](docs/en/creating-skills.md)
- [Model routing](docs/en/model-routing.md): which agent uses which model, with measurements ([method](docs/en/eval-harness.md))
- [Hooks](docs/en/hook-reference.md), [MCP servers](docs/en/mcp-reference.md), and [plugins](plugins/README.md) (Korean)
- [Kiro version compatibility](docs/en/kiro-compatibility.md), [Agent Focus Mode](docs/en/agent-focus-mode.md), and [Kiro Crew](docs/en/crew-integration.md)
- [Claude Code and Kiro compared](docs/en/claude-vs-kiro.md), [moving from Claude Code](docs/en/migration-from-claude.md), and [prompt templates](docs/en/prompt-templates.md)

## Contributing

This is a public mirror, so pull requests are not accepted. Please report bugs and ideas in
[Issues](https://github.com/TeiNam/kiro-with-harness/issues). If you fork it, see [Development](docs/en/development.md).

## License

[MIT](LICENSE). Anyone may use, change, and redistribute it. The MIT license covers only the parts made for this repository.
Many skills and agents started from [ECC](https://github.com/affaan-m/ECC), and others come from
[im-not-ai](https://github.com/epoko77-ai/im-not-ai), [ponytail](https://github.com/DietrichGebert/ponytail), and
[frontend-slides](https://github.com/zarazhangrui/frontend-slides). Their licenses are in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
