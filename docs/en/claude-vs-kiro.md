# Claude Code vs Kiro (CLI · IDE) Differences Guide

> Compares Claude Code and Kiro's **two forms — CLI and IDE** against their official docs,
> and summarizes what changes when applying a Claude Code-based harness to Kiro.
> First written 2026-03-22 · **Fully revised 2026-07-11** (Kiro CLI added, official docs re-verified) · **Partially revised 2026-12-18** (Kiro CLI 3.12 — subagent, skill, and model rows checked against the running CLI)
>
> **Verified as of**: 2026-07-11 (full document), 2026-12-18 (subagent, skill, and model rows). Product versions — Claude Code ~v2.1.x, Kiro IDE 1.0.116, Kiro CLI 3.12.0 (V3 engine).
> Citations are consolidated in the final [Reference Sources](#6-reference-sources) section.

---

## 1. The Three Products: Relationship and Config Locations

| | Claude Code | Kiro CLI | Kiro IDE |
|---|---|---|---|
| **Form** | Terminal coding agent (+ IDE extension) | Terminal agent | VS Code-based agentic IDE |
| **Config root** | `.claude/`, `~/.claude/`, `CLAUDE.md` | `.kiro/`, `~/.kiro/` | `.kiro/`, `~/.kiro/` |
| **Launch** | `claude`, `claude -p` (headless) | `kiro-cli`, `kiro-cli chat` (legacy `q` also works) | Kiro app |
| **Lineage** | Anthropic native | **Successor to Amazon Q Developer CLI** | AWS native (VS Code fork) |

**Key fact 1 — Kiro CLI is the next update of the Amazon Q Developer CLI.** The official docs state verbatim: "Kiro CLI is the next update of the Q CLI" (released 2025-11-17, auto-migration 2025-11-24). Existing Q CLI workflows, subscription, and auth keep working; the entry point changed `q` → `kiro-cli` (`q`/`q chat` still work), the license changed Apache 2.0 → AWS IP License, and "Amazon Q rules" became "Kiro steering." In other words, the harness's `agents/cli/*.json` (agent-v1 schema) *is* the Kiro CLI agent format.

**Key fact 2 — Kiro CLI and IDE share the `.kiro/` convention.** Both forms use workspace `.kiro/` and home `~/.kiro/` (steering, agents, hooks, `settings/mcp.json`). Only the CLI-only paths differ: `~/.kiro/settings/cli.json` (CLI settings), `~/.kiro/prompts`. The `KIRO_HOME` env var overrides `~/.kiro`. Legacy Amazon Q paths (`~/.aws/amazonq/*`) are still read by the CLI for backward compatibility, but new config is written to `.kiro`, and when both exist `.kiro` wins.

**Q CLI → Kiro CLI config migration mapping** (official migrating-from-q):

| Config | Kiro | Legacy Amazon Q |
|---|---|---|
| MCP (user) | `~/.kiro/settings/mcp.json` | `~/.aws/amazonq/mcp.json` |
| MCP (workspace) | `.kiro/settings/mcp.json` | `.amazonq/mcp.json` |
| Agents (user) | `~/.kiro/agents` | `~/.aws/amazonq/cli-agents` |
| Agents (workspace) | `.kiro/agents` | `.amazonq/cli-agents` |
| Steering/rules (user) | `~/.kiro/steering` | `~/.aws/amazonq/rules` |
| Prompts (user) | `~/.kiro/prompts` | `~/.aws/amazonq/prompts` |

> Tool names were simplified too. In CLI V3 agent `tools` use category tags (`read`, `write`, `shell`, `web`, `subagent`) and runtime IDs are `read_file`, `grep_search`, `file_search`, `fs_write`, `str_replace`, `execute_bash`, `remote_web_search`, `web_fetch`, `invoke_sub_agent`. The CLI 2.x `use_aws`, `thinking`, `todo_list`, and `report_issue` tools are not V3 built-ins.

---

## 2. Key Differences at a Glance

| Area | Claude Code | Kiro CLI | Kiro IDE |
|------|-------------|----------|----------|
| **Rules/Memory** | `CLAUDE.md` hierarchy + `.claude/rules/` + `@import` | `.kiro/steering/*.md` (shared) | `.kiro/steering/*.md` (always/fileMatch/manual/auto) |
| **Global rules** | `~/.claude/CLAUDE.md`, `~/.claude/rules/` | `~/.kiro/steering/` | `~/.kiro/steering/` |
| **AGENTS.md** | Supported via `@AGENTS.md` import | Supported | Supported (always included, no inclusion modes) |
| **Hooks** | `hooks` in `settings.json` (many events) | V3: standalone `.kiro/hooks/*.json` / `~/.kiro/hooks/*.json` (+ profile-scoped inline array) | `.kiro/hooks/*.json` v1 (PascalCase triggers) |
| **Hook handlers** | `command`·`http`·`mcp_tool`·`prompt`·`agent` | `command`·`agent` | `command`·`agent` |
| **Slash commands** | Built-in + custom (`.claude/commands/*.md`, unified with Skills) | Yes: `/model`,`/plan`,`/agent`,`/compact`, etc. | manual steering & subagents exposed as `/name` |
| **Custom agents** | `.claude/agents/*.md` | `.kiro/agents/*.json` (or v3 md) | `.kiro/agents/*.md` |
| **Built-in subagents** | Explore, Plan, general-purpose | `general-task-execution`·`introspect`·`validation` — visible only in the built-in `kiro_default` agent, not exposed to custom agents (verified on 3.12). Built-in agents are `kiro_default`/`kiro_help`/`kiro_planner` | context gathering, general purpose, validation |
| **Skills** | Agent Skills (`.claude/skills/*/SKILL.md`) | Agent Skills (`~/.kiro/skills/`·`.kiro/skills/`·`~/.agents/skills/`, exposed as slash commands) | Agent Skills (`~/.kiro/skills/`·`.kiro/skills/`, exposed as slash commands) |
| **Specs** | None | None | `.kiro/specs/` (requirements→design→tasks) — Kiro IDE exclusive |
| **MCP config** | `.mcp.json` (scope local/project/user) | `.kiro/settings/mcp.json` + agent-embedded | `.kiro/settings/mcp.json` |
| **Remote (HTTP) MCP** | stdio/SSE/HTTP + OAuth | HTTP + OAuth (clientSecret supported) | HTTP + OAuth (PKCE public only) |
| **Session/Context** | `/compact`·auto-compact·`/clear`·checkpoints (`/rewind`) | auto compaction + `/compact`·`/rewind`, auto-saved sessions | Managed internally by Kiro |
| **Model routing** | `/model` (persists), `CLAUDE_CODE_SUBAGENT_MODEL` | `/model` (→ saved to `cli.json`), `/effort` | model dropdown, reasoning effort, per-agent `model` |
| **Plugins** | Plugins & marketplaces | Powers (V3: `kiro-cli powers install`) | Powers (capability bundles) |

---

## 3. Detailed Differences by Area

### 3.1 Rules / Memory ↔ Steering

**Claude Code** loads rules through the `CLAUDE.md` hierarchy. Files discovered in order managed(policy) > user (`~/.claude/CLAUDE.md`) > project (`./CLAUDE.md` or `./.claude/CLAUDE.md`) > local (`./CLAUDE.local.md`) are **all concatenated** (not overridden). `@path` imports pull in other files (recursive to depth 4), and `.claude/rules/` supports path scoping via `paths:` frontmatter. `/memory` inspects/edits loaded files; `/init` generates a starter `CLAUDE.md`. Auto memory (`MEMORY.md`) is on by default.

**Kiro** (shared by CLI and IDE) uses **Steering**. `.kiro/steering/*.md` (workspace), `~/.kiro/steering/` (global; workspace wins). There are **four** inclusion modes:

| Mode | Behavior | Use Case |
|------|----------|----------|
| `always` (default) | Included in every conversation | Coding style, security rules |
| `fileMatch` | Included when `fileMatchPattern` files are open | TypeScript (`**/*.ts`), Python (`**/*.py`) |
| `manual` | Invoked explicitly with `#name` (also exposed as `/name` slash in the IDE) | Review checklist, planning template |
| `auto` | Description-matched via `name`+`description` (skill-like) | Situation-detected knowledge |

Foundational files `product.md`·`tech.md`·`structure.md` are always included. **AGENTS.md** (the agents.md standard) is supported in `~/.kiro/steering/` or the workspace root and is always included (no inclusion modes). Reference files with `#[[file:path]]`.

```markdown
---
inclusion: fileMatch
fileMatchPattern: "**/*.ts,**/*.tsx"
---
# TypeScript Coding Rules
```

---

### 3.2 Hook System

All three support event-driven automation, but registration location, events, and handlers differ.

**Claude Code** — registered in the `hooks` key of `settings.json` (user/project/local/managed) plus plugin `hooks/hooks.json` and skill/agent frontmatter. Events expanded greatly: `PreToolUse`, `PostToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStop`, `SessionStart`, `SessionEnd`, `PreCompact`, `Notification`, plus `SubagentStart`, `PostToolUseFailure`, `PermissionRequest`, `TaskCreated`, `TaskCompleted`, `PostCompact`, and more. Handler types are also varied — `command`·`http`·`mcp_tool`·`prompt`·`agent` (no longer just "command + exit 2"). Command hooks receive event JSON on stdin and block with exit 2.

**Kiro CLI (V3)** — two current placements.
- **Standalone hook files**: `.kiro/hooks/<name>.json` (workspace) or `~/.kiro/hooks/<name>.json` (global, every workspace), `"version":"v1"`, applied to **all agents and sub-agent sessions**. Triggers are PascalCase (`SessionStart`, `UserPromptSubmit`, `PreToolUse` (can block), `PostToolUse`, `PostFileCreate`/`PostFileSave`/`PostFileDelete`, `PreTaskExec`/`PostTaskExec`, `Stop`, `SessionEnd`); `matcher` takes a tool selector (`read`, `write`, `shell`, `web`, `@mcp`, `@<server>`) or a regex against the V3 tool ID.
- **Profile-scoped inline hooks**: a `hooks` array in the agent file with the same fields. The CLI 2.x camelCase object form (`agentSpawn`, `preToolUse` keyed by `fs_write`/`execute_bash`) is accepted only as compatibility input; `/upgrade-agent` (or `kiro-cli agent upgrade <dir>`) converts it.

**Kiro IDE** — `.kiro/hooks/*.json` (`"version":"v1"`). Triggers (PascalCase): `SessionStart`, `Stop`, `PreToolUse` (blocks), `PostToolUse`, `PreTaskExec` (blocks), `PostTaskExec`, `UserPromptSubmit` (blocks), `PostFileCreate`/`PostFileSave`/`PostFileDelete`. Actions are `{type:"command", command}` or `{type:"agent", prompt}`. Exit 0=success (SessionStart/UserPromptSubmit send STDOUT→context), 2=block (STDERR→agent).

**Kiro hook JSON example** (shared IDE/CLI v1 format)

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Security review before write operation",
      "trigger": "PreToolUse",
      "matcher": "write",
      "action": {
        "type": "agent",
        "prompt": "Verify this write complies with security rules: no hardcoded secrets, user input validated, SQL injection prevented"
      },
      "enabled": true
    }
  ]
}
```

> **Note**: to avoid terminal blocking, handle linting/type-checking with an `agent` action + diagnostics instead of a `command` action.

---

### 3.3 Agents / Subagents

**Claude Code** — `.claude/agents/*.md` (project) and `~/.claude/agents/` (user). Frontmatter `name`·`description` (required), `tools`/`disallowedTools`, `model` (`sonnet|opus|haiku|inherit`, default `inherit`), plus `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `isolation: worktree`, and more. Each subagent runs in an isolated context and returns only a summary. Built-ins: **Explore, Plan, general-purpose**. Invoke via `@agent-<name>` or `--agent`.

**Kiro CLI** — agents live in `.kiro/agents/*.json` (local)·`~/.kiro/agents/*.json` (global). V3 schema fields: `name`, `description`, `prompt` (inline or `file://`), `model`, `mcpServers`, `tools`, `excludedTools`, `permissions`, `resources` (`file://`·`skill://`·knowledgeBase), `hooks`, `includeMcpJson`, `includePowers`, `welcomeMessage`. Two fields split visibility from authorization:
- `tools` — which tools the agent can **see** (category tags `read`/`write`/`shell`/`web`/`subagent`, `knowledge`, `@server`, `@server/tool`, `@builtin`, `*`)
- `permissions` — what those tools may **do**: `rules` of `capability` (`fs_read`, `fs_write`, `shell`, `web_fetch`, `web_search`, `mcp`, `subagent`, `skill`, …) × glob `match` × `effect` (`allow`/`ask`/`deny`), plus presets under `policies` (e.g. `read-only-shell`). Deny always wins across scopes, and a sub-agent's tool call runs without a prompt only when the parent session also allows it.

The CLI 2.x fields `allowedTools`, `toolsSettings`, and `toolAliases` are not part of the V3 schema; V3 skips a profile that still relies on them until it is upgraded.

Built-in agents `kiro_default`/`kiro_help`/`kiro_planner` (not editable). A Markdown-based v3 self-contained format also exists. `kiro-cli agent set-default <name>`, `kiro-cli chat --agent <name>`.

**Kiro IDE** — custom agents are `.kiro/agents/*.md`. Frontmatter `name` (required)·`description`·`tools` (tags `read`/`write`/`shell`/`web`/`subagent`/`context`/`@mcp`/`@builtin`/`*`)·`model` (default: inherits chat model)·`includeMcpJson` (default false)·`includePowers` (default false)·`mcpServers`·`permissions.rules` (allow|deny|ask, default ask). Built-in subagents are **context gathering** (explore the project), **general purpose** (parallelize work), and **validation** (check a finished change against the request; rolling out gradually). Each runs in its own isolated context in parallel. **Constraints**: subagents **cannot access Specs**, and **Hooks do not fire within subagents**. Invoke via description auto-match, `/name`, or "use the X subagent."

---

### 3.4 Slash Commands

The previous edition's claim "Kiro has no slash commands" was **an error**. In reality:

- **Claude Code** — built-in commands (`/help`,`/init`,`/memory`,`/compact`,`/clear`,`/model`,`/config`,`/permissions`,`/mcp`,`/plugin`,`/agents`,`/hooks`,`/context`,`/rewind`,`/resume`,`/plan`,`/review`,`/security-review`, etc.) plus custom ones (`.claude/commands/*.md`). Custom commands are now **unified with Agent Skills** (both `.claude/commands/deploy.md` and `.claude/skills/deploy/SKILL.md` create `/deploy`; skill wins if both exist). Some built-ins (`/init`,`/review`,`/security-review`) are exposed to the model via the **Skill** tool.
- **Kiro CLI** — a rich set of slash commands: `/model`, `/effort low|medium|high|xhigh|max`, `/context`, `/compact`, `/spawn`, `/plan`, `/agent`, `/mcp`, `/tools`, `/checkpoint`, `/goal`, `/rewind`, `/tangent`, `/knowledge`, `/usage`, etc. Skills in `.kiro/skills/` auto-appear as slash commands.
- **Kiro IDE** — instead of a separate command system, `manual` steering and subagents are exposed as **`/name`**.

---

### 3.5 Skills

- **Claude Code** — Agent Skills. Each skill directory has a `SKILL.md` (frontmatter `description` + body); supporting files load on demand. Locations `~/.claude/skills/` (personal)·`.claude/skills/` (project)·enterprise·plugin, precedence enterprise > personal > project. The model reviews a skill listing each turn and invokes relevant skills (model-invoked), or the user invokes `/skill-name`. Follows the open Agent Skills standard (agentskills.io).
- **Kiro CLI** — Agent Skills standard. Skills in `~/.kiro/skills/` and `.kiro/skills/` (and `.agents/skills/` since 3.7.1) load progressively and are exposed as slash commands. Custom agents also inherit the skill catalog without `resources` (verified on 3.12). An MCP server can also provide skills (`mcp/<server>::<skill>`, 3.7+).
- **Kiro IDE** — Native support for Agent Skills (workspace `.kiro/skills/`, global `~/.kiro/skills/`, invoked with `/skill-name`). Since harness v5.0.0, the IDE tier also installs skills as skill directories rather than as steering.

| Skill Type | Kiro Conversion |
|----------|-----------|
| Workflow quality (test-driven-development, verification-before-completion, etc.) | Skill as-is (superpowers bridge) — if an always-on rule is needed, only a short digest goes to `always` steering |
| Language/framework rules (python, rust, etc.) | `fileMatch` steering (language rules) + needed skills |
| Domain procedures (fastapi-backend-best-practices, docker-patterns, etc.) | Skill as-is (`.kiro/skills/`) |

---

### 3.6 Specs (Kiro IDE Exclusive)

This feature exists only in Kiro IDE (not in the CLI or Claude Code). Under `.kiro/specs/`, each spec has three files — `requirements.md` (or `bugfix.md`)·`design.md`·`tasks.md` — for incremental development through **Requirements → Design → Tasks**. Feature Specs offer Requirements-First or Design-First; Quick Plan generates all three without approval gates. "Run all Tasks" builds a dependency graph and executes independent tasks concurrently in **waves**.

| Claude Code Workflow | Kiro Spec Application |
|---------------------|--------------|
| Planning format | Requirements section of a spec |
| TDD steps | Organize spec tasks as RED→GREEN→REFACTOR |
| Verification loop | Include verification steps in task completion criteria |

---

### 3.7 MCP

- **Claude Code** — `.mcp.json` (project root, committed to VCS). Transports stdio/SSE (deprecated)/HTTP (recommended), scopes local (default)/project/user, `${VAR}`·`${VAR:-default}` expansion, OAuth (HTTP/SSE, tokens auto-refreshed). Manage connections/auth with `/mcp`.
- **Kiro CLI** — loading priority **agent `mcpServers` > `.kiro/settings/mcp.json` (workspace) > `~/.kiro/settings/mcp.json` (global)**. Remote HTTP MCP supported (`url`, `type:"http"`), and OAuth is richer than the IDE — it also supports **`clientSecret` (confidential clients)**. Only changed servers hot-reload on save. `kiro-cli mcp add|remove|list|import|status`, `/mcp auth`.
- **Kiro IDE** — `.kiro/settings/mcp.json` (workspace) + `~/.kiro/settings/mcp.json` (global), merged with workspace precedence. Local keys `command`/`args`/`env`/`disabled`/`autoApprove`/`disabledTools`, remote keys `url`/`headers`/`oauth`. Remote HTTP MCP supported, but **public PKCE clients only** (no client_secret).

> This repo can centralize proxy-eligible MCP servers via a local **mcp-proxy**. See the installer's `--mcp-proxy` option and details in [mcp-reference.md](./mcp-reference.md) and `mcp-proxy/README.md`.

---

### 3.8 Model · Context · Session

**Claude Code** — the developer controls session/context/model directly. Context: `/compact` (+ `autoCompactEnabled` auto), `/clear`, checkpoints (`fileCheckpointingEnabled`, `/rewind` restores file/conversation snapshots). Model: `/model` (persists the choice as default; aliases `sonnet|opus|haiku|opusplan|sonnet[1m]`, etc.), `model` in `settings.json`, subagent model resolution `CLAUDE_CODE_SUBAGENT_MODEL` env > per-invocation > frontmatter > main. Headless `claude -p --output-format text|json|stream-json`.

**Kiro CLI** — **auto compaction** when the context window overflows (+ manual `/compact`); sessions auto-save every turn (`--resume`). `/model` (choice auto-saved to `~/.kiro/settings/cli.json`), `/effort low|medium|high|xhigh|max`, `/context show|add|remove|clear`. `kiro set-default cli|ide` switches the default entry point.

**Kiro IDE** — session persistence and context compaction are **managed internally** (no separate scripts). Model via the chat dropdown + per-model reasoning effort, overridable per agent via the `model` frontmatter.

**Model roster** (Kiro, excerpt as of 2026-12-18 from `kiro-cli chat --list-models` and kiro.dev/docs/models — Cost is a multiple relative to Auto=1.0x):

| Model | Context | Multiplier | Notes |
|------|---------|------|------|
| Claude Opus 5.5 | 1M | 2.0x | Active; harness ceiling tier |
| Claude Sonnet 5.5 | 1M | 1.3x | Active; harness balanced tier |
| Claude Haiku 5.5 | 1M | 0.06x (≤100K tokens), 0.3x above | Active (GA 2026-11-04); harness cost-optimized tier |
| Claude Fable 5.2 | 1M | 6x | Enterprise + model governance approval, US only — harness uses it for sessions only (do not pin) |
| GPT-6.2 Astra / GPT-6 Luna | 1M | 7.2x / 0.2x (≤272K tokens, 2x above) | Limited Enterprise release — sessions only |
| Amazon Ergo | 1M | 1.2x | Experimental (Pro and above), no effort setting — harness does not assign it |
| GPT-5.6 Sol / Terra / Luna | 1M | 4.4x / 2.2x / 0.6x (≤272K tokens) | Active |
| Auto | — | 1.0x | model router |
| Claude Opus 5 / Sonnet 5 / Haiku 4.5 | 1M / 1M / 200K | 2.2x / 1.3x / 0.4x | previous generation |
| Claude Opus 4.8 | 1M | 2.2x | Previous generation, but the **default service model**, which is why the CLI global install sets `chat.defaultModel` to `claude-opus-5.5` |

> The full roster is much larger (DeepSeek·MiniMax·GLM·Qwen, etc.). See kiro.dev/docs/models for the latest list and available regions.

---

### 3.9 Product-Exclusive Features

| Feature | Description |
|------|------|
| **Claude Code — Plugins & marketplaces** | `.claude-plugin/plugin.json` + `skills/`·`commands/`·`agents/`·`hooks/`·`.mcp.json` bundle. Install with `/plugin`, register marketplaces via `extraKnownMarketplaces` (official `claude-plugins-official`, `claude-community`). |
| **Claude Code — Output styles** | `outputStyle` setting / `~/.claude/output-styles`. Alters the system prompt's role/tone/format (Default/Proactive/Explanatory/Learning). |
| **Claude Code — Plan mode** | `--permission-mode plan`, `Shift+Tab`, `/plan`. Read-only research that proposes a plan. |
| **Kiro IDE — Autopilot/Supervised** | Autopilot (default): autonomous multi-file edits (view all changes/revert/interrupt). Supervised: per-hunk and per-file accept/reject on each edit. |
| **Kiro IDE — Powers** | On-demand capability bundles (`POWER.md` steering + MCP + optional hooks). Activate by keyword to avoid context overload. Partners include Datadog·Figma·Neon·Stripe. |
| **Kiro IDE — Agent Focus (experimental)** | Chat-first layout (v1.0+, top-right toggle): agent conversations centered, a parallel-sessions list, and an auxiliary panel for specs/diffs. It is a **UI view, not a context-scoping mode** — steering/agents/hooks/MCP apply unchanged and it introduces no `.kiro/` config. Switch back to IDE view for settings, Powers/skills, MCP management, terminal, and direct file editing. |
| **Kiro CLI — Parallel/session tools** | `/spawn` (parallel session), `/tangent`, `/goal`, `/knowledge`, auto-saved/resumable sessions. |

---

## 4. Harness (kiro-with-harness) Mapping

This repo's installer places assets by **tier (cli|ide) × workload**.

| Asset | CLI tier | IDE tier |
|------|----------|----------|
| Agents | `~/.kiro/agents/*.json` (V3-native JSON: tag `tools` + `permissions`, verbatim) | `.kiro/agents/*.md` (Markdown) |
| Steering | `~/.kiro/steering/minimal-core.md` + `ponytail.md` (always). The collaboration guide lives in the orchestrator prompt | `.kiro/steering/*.md` (always/fileMatch) |
| Hooks | `~/.kiro/hooks/*.sh` gate scripts + `~/.kiro/hooks/*.json` (v1, V3) | `.kiro/hooks/*.json` (v1) |
| MCP | Agents carry their own `mcpServers` (no global mcp.json generated) | `.kiro/settings/mcp.json` (general + docker; proxy URLs with `--mcp-proxy`) |
| Skills | `~/.kiro/skills/<skill>/` (progressive) | `.kiro/skills/<skill>/` (progressive, reference files included) |

> **Note**: Kiro CLI also reads `~/.kiro/settings/mcp.json` (shared convention), but the harness CLI tier **intentionally** does not create a global mcp.json — agents carry their own `mcpServers` so as not to overwrite IDE settings. For full MCP/proxy behavior see [mcp-reference.md](./mcp-reference.md).

**Claude Code-exclusive assets that are hard to convert**

| Component | Reason |
|----------|------|
| `.claude/commands/*.md` (custom commands) | Kiro CLI has slash commands but a different format — move the knowledge to steering/skills |
| Claude Code hooks' `http`·`mcp_tool` handlers | Kiro hooks support only `command`·`agent` |
| `isolation: worktree` subagents | No equivalent concept in Kiro |
| Plugins & marketplaces | Kiro Powers (Agent Plugins spec, root `plugin.json`) do not read the `.claude-plugin/` format — see the verdicts (bridge, external-cli, native) in `plugins/README.md` |
| `CLAUDE.md` | Move to `AGENTS.md` (Kiro-supported) or steering |

---

## 5. Kiro Project Structure (After Conversion, IDE Tier Example)

```
.kiro/
├── steering/
│   ├── minimal-core.md          (always)    ← rules/common/minimal-core.md
│   ├── ponytail.md              (always)    ← rules/common/ponytail.md
│   ├── typescript-rules.md      (fileMatch: **/*.ts,**/*.tsx)
│   └── python-rules.md          (fileMatch: **/*.py)
├── skills/
│   └── <skill>/                 (progressive) ← whole skills/<skill>/ directory
├── hooks/                              ← v1 JSON, generated by the tier installer
│   ├── pre-write-guard.json            (PreToolUse/write → agent)
│   └── git-pipeline-guard.json         (PreToolUse/shell → agent)
├── agents/                       ← IDE: *.md / CLI: *.json
├── specs/                        ← Kiro IDE exclusive
└── settings/
    └── mcp.json                 ← Selected from mcp-configs/mcp-servers.json (proxy URLs with --mcp-proxy)
```

---

## 6. Reference Sources

All official docs, **verified 2026-07-11** (subagent, skill, model, and Powers rows verified 2026-12-18: /docs/custom-agents/subagents/ · /docs/skills/ · /docs/models/ · /docs/models/effort/ · /docs/powers/ · /changelog/cli/3-11/ · /changelog/cli/3-12/).

**Claude Code** (docs.claude.com/en/docs/claude-code):
memory · settings · commands · skills · sub-agents · hooks · plugins · mcp · output-styles · permission-modes · checkpointing · model-config · headless

**Kiro** (kiro.dev/docs):
- Product/install: /docs/ · /docs/getting-started/installation/ · /docs/cli/
- Kiro CLI ↔ Q CLI: /docs/cli/migrating-from-q/ (2026-07-01)
- IDE: /docs/specs/ · /docs/steering/ · /docs/hooks/ · /docs/custom-agents/ · /docs/chat/subagents/ · /docs/mcp/configuration/ · /docs/models/ · /docs/chat/autopilot/ · /docs/powers/
- CLI: /docs/cli/custom-agents/configuration-reference/ · /docs/cli/v3/agent-config/ · /docs/cli/v3/hooks/ · /docs/cli/mcp/configuration/ · /docs/cli/reference/slash-commands/ · /docs/cli/reference/cli-commands/ · /docs/cli/chat/context/
