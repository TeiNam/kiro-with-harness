# Installation Guide

> This guide replaces the former profile-based model. The installer now selects assets by
> **tier × category tree** (major category → sub-category → detail option), with a legacy low-level
> **workload** surface maintained for backward compatibility. New here? Start with the [README](../../README.md).

## Model

```
node install.js <cli|ide> [--scope global|workspace] [--category <list>] [--<category>=<list>] [--<category>-<sub>=<list>] [--workload a,b|all] [--review-backend kiro|claude|cross] [--dry-run]
```

- **Tier** — `cli` (for `kiro-cli chat`, V3 engine only: V3-native JSON agents with tag-based `tools` and `permissions`, standalone `hooks/*.json` gate hooks, `skill://` skills) or `ide` (for Kiro IDE: Markdown agents, `.kiro/hooks/*.json` v1 JSON hooks, steering).
- **Scope** — `global` (`~/.kiro`, CLI default) or `workspace` (project `.kiro`, IDE default).
- **Category** — major categories (dev, cloud, ai, data, research, writing) + sub-category drill-down (--dev=rust,python). `core` is always installed; unselected levels default to all sub-options. For backward compatibility, `--workload` remains available for direct low-level workload key specification.

## Categories

Select by **category tree**: major categories (dev, cloud, ai, data, research, writing), then sub-categories and optional detail levels. `core` is always installed.

| Category | Sub-Category | Detail | Mapped Workloads | Purpose |
|----------|--------------|--------|------------------|---------|
| **dev** | frontend | — | frontend, typescript | React / Next / Vite / TypeScript |
| | python | — | python | FastAPI |
| | rust | — | rust | Rust backend |
| | nodejs | — | node, javascript | Node.js / Prisma |
| | go | — | go | Go backend |
| | java | — | java | Java |
| | kotlin | — | kotlin | Kotlin |
| | cpp | — | cpp | C/C++ system |
| | csharp | — | csharp | C# backend |
| | php | — | php | PHP |
| | perl | — | perl | Perl scripting |
| | apple | — | swift | iOS/macOS (Swift/SwiftUI) |
| | mobile | — | mobile | Android / Flutter |
| | architecture | — | architecture | ADR / diagrams / onboarding |
| | obsidian | — | obsidian, frontend | Obsidian plugins |
| | chrome | — | frontend | Chrome extensions (reserved) |
| | claude | — | ai-agent | Claude Code plugins (reserved) |
| **cloud** | infra | — | cloud | IaC · EKS · ECS · Lambda · observability |
| | finops | — | finops | Billing · Pricing |
| | integration | — | cloud | SNS · SQS · MQ · Step Functions |
| **ai** | llm | — | ai | LLM use (Bedrock · Claude API · pytorch) |
| | agent | — | ai-agent | Agent/harness building (loop · mcp) |
| **data** | duckdb | — | python-data | DuckDB analysis |
| | python-data | — | python-data, ai | Python analytics (pandas / pytorch / MLE) |
| | aws-analytics | — | cloud, python-data | AWS analytics (Glue · Athena · S3 Tables · Iceberg) |
| | mongodb | — | mongodb | MongoDB schema design |
| | dynamodb | — | dynamodb | DynamoDB design |
| **research** | websearch | — | research | Web search · research (exa · brave MCP) |
| | report | — | report | Tech report writing · verification |
| **writing** | general | — | writing | General writing (blogging · PPT · creative · translation) |
| | social | voice / content / visual | writing | Social content (LinkedIn, etc.) |

**Selection rules:**
- `--category=dev,cloud` — select entire major categories.
- `--dev=rust,python` — select sub-categories (auto-enables dev).
- `--dev=apple` — select apple platform (no sub-drill; maps to [swift]).
- Unselected levels default to **all** sub-options.
- `--workload=<key,...>` — low-level direct workload specification (legacy surface, merges via union with categories).

**Cloud workload details:** The `cloud` category spans AWS DevOps (IaC, containerization, observability) and integration (messaging); FinOps (Billing/Pricing MCP, cost tracking) is a separate `finops` workload selected via `--cloud=finops` (included automatically with `--category=cloud`). The cloud suite also includes **data engineering**: S3 Tables / Iceberg / Athena lakehouse, DMS/Glue/Kinesis/MSK/Flink ETL & CDC, RDBMS→S3/OpenSearch log offloading, EKS/MSK version-currency checks, Terraform deployment (see [aws-cloud](../../skills/aws-cloud/SKILL.md), [aws-lakehouse](../../skills/aws-lakehouse/SKILL.md), [aws-etl-cdc](../../skills/aws-etl-cdc/SKILL.md), [log-data-offloading](../../skills/log-data-offloading/SKILL.md), [terraform-deployment](../../skills/terraform-deployment/SKILL.md)).

**Legacy workload surface:** `--workload=<key,...>|all` remains available for direct low-level workload key specification. It merges with category selections (union). There is no hidden/isolated workload key — every workload is reachable from the category tree, and `scripts/lib/categories.js` has a coverage test that fails if one isn't.

## Examples

```bash
# Rust backend, native Kiro review, workspace
node install.js cli --scope workspace --dev=rust --review-backend kiro

# Cloud / IaC work (DevOps + FinOps + data engineering)
node install.js cli --scope global --category=cloud

# IDE project: TypeScript + frontend
node install.js ide --dev=frontend,nodejs

# Data engineering: DynamoDB + AWS analytics
node install.js cli --scope workspace --data=dynamodb,aws-analytics

# Multiple specializations
node install.js ide --category=dev,cloud --dev=python --review-backend claude

# Low-level direct workload (legacy, backward compatible)
node install.js cli --scope global --workload rust,mongodb,cloud
```

## Review backend

`--review-backend` controls code review only:

- `claude` (default) — route review through `peer-reviewer`, which calls terminal Claude Code (`claude -p`) for a cross-model second opinion (Kiro + Claude, 2-way).
- `cross` — same routing as `claude`, but `peer-reviewer` gathers **both** Claude Code (`claude -p`) and Codex CLI (`codex`) into a Kiro + Claude + Codex 3-way review, and installs an on-demand `cross-review.sh` (`bash .kiro/hooks/cross-review.sh`). Opt-in, not an automatic hook; each external CLI degrades gracefully.
- `kiro` — install native Kiro reviewer agents (code-reviewer, security-reviewer, database-reviewer, and doc-clarity-reviewer).

Programming, build, and orchestrator agents are always Kiro-native regardless of this toggle.

## Orchestrator model

The `kiro-cli` orchestrator (CLI global only) is assigned the **deep-reasoning capability tier**, which defaults to **`claude-opus-5.5`**. The CLI global install also sets `chat.defaultModel` to this model, so agents without a pin (`kiro_default`, Crew) do not fall back to the older service default (`--target` installs only show the command). The default effort is `high`. To request deeper reasoning, raise it in this order:

- `/effort xhigh` → `max` (or `kiro-cli chat --effort max`) — current session only (V3 does not save it as a default). In a 2026-12 live check, `max` used several times more credits and time for the same result, so it is not the default
- `kiro-cli settings chat.modelDefaults '<json>'` — per-model defaults. This setting replaces the whole object, so the installer prints one command covering every model the provider uses
- With an approved Enterprise profile, a Fable 5.2 session (`kiro-cli chat --model claude-fable-5.2`, `fable-mode` skill), then other model families

For detailed model routing policy, tier assignments across agents, and provider-specific mappings, see [Model routing](model-routing.md).

## Global ↔ workspace inheritance

A workspace install inherits (skips) any file byte-identical to one already installed globally, so `--scope workspace` only adds what differs from your global baseline. Run `node install.js --status --scope global` to inspect the global manifest — it also reports the installed harness version (`sourceVersion`, recorded from `package.json`) and flags whether the install is **outdated** relative to the current source.

## What gets installed

`core` assets are always installed. Everything else follows the categories you select.

### CLI tier (`kiro-cli chat`)

V3-native JSON agents (tag-based `tools` and capability `permissions`), skills as progressive `skill://` resources, always-on steering, and two gate hooks. It requires the Kiro CLI V3 engine: `kiro-cli settings chat.agentEngine v3`, or `kiro-cli --v3` for one session.

| Scope | Agents |
|---|---|
| **Global** (`~/.kiro/agents/`), always | kiro-cli (orchestrator), architect, deep-researcher, peer-reviewer, refactor-cleaner, translator-docs |
| Global, with the `cloud` workload | devops |
| Global, with `--review-backend kiro` | code-reviewer, security-reviewer |
| **Workspace** (`.kiro/agents/`), always | build-error-resolver, e2e-runner |
| Workspace, with the `report` workload | tech-doc-writer, doc-quality-detector, tech-fidelity-auditor, tech-writer-monolith (they serve the `tech-writer` skill) |
| Workspace, with `--review-backend kiro` | database-reviewer (`mongodb` or `dynamodb` workload), doc-clarity-reviewer (`report` workload) |

The gate hooks and the orchestrator come only with the global scope. A global install also runs two commands that change your Kiro CLI settings: `kiro-cli agent set-default kiro-cli` and `kiro-cli settings chat.defaultModel <orchestrator model>`. With `--target`, the installer only prints them.

### IDE tier (Kiro IDE)

Markdown agents with the same roles (without the `kiro-cli` orchestrator), hook files, steering, and whole skill directories in the workspace `.kiro/`. The IDE loads a skill when its description matches, and `/skill-name` invokes it directly.

### Steering

- **Both tiers, always on:** `minimal-core.md` (working style, dependencies, security, git pipeline, AWS and Terraform gate) and `ponytail.md`.
- **IDE only, per file type:** one rules file for each selected language (`fileMatch`).
- The CLI install does not copy `agents/AGENTS.md`, because the orchestrator prompt already contains the collaboration guide. Every harness agent prompt also carries a short ponytail summary. The full steering copy stays because it is the only way ponytail reaches sessions without a harness prompt (`kiro_default`, Crew).

### Hooks

Both tiers run the same two gate scripts before a tool call, and exit code 2 blocks the call. `pre-write-guard` stops hardcoded secrets and oversized writes. `pre-push-guard` (`git-pipeline-guard` in the IDE) stops a `git push` that updates or deletes the default branch. The scripts need `bash` and `python3`; without `python3` they let every call through. Triggers, bypass variables, and limits: [Hook reference](hook-reference.md).

### Skills

Skills are tagged by workload, and the installer copies only the ones that match. The full list is in the [Skill catalog](skill-catalog.md). Shared skills are kept in sync with the companion Claude Code harness, [my_harness_for_claude_code](https://github.com/TeiNam/my_harness_for_claude_code), and adapted to Kiro tool names and paths. Skills that come from upstream instead are listed in [Plugins](../../plugins/README.md).

## Existing files, updates, and removal

The installer records every file it writes in `.harness-manifest.json` in the target `.kiro` directory.

**Existing files are overwritten without a backup.** A file with the same name as a harness file is replaced. Files with other names stay as they are. Commit or copy your `.kiro` directory first, and use `--dry-run` to see each file that would be written.

**`settings/mcp.json` is merged (IDE tier).** Servers you added or edited and your other settings stay. The installer only updates or removes servers that it wrote and you did not change. If a name is used by both, yours wins. If the file is not valid JSON (comments included), the installer leaves it alone and prints a warning.

**Running the installer again replaces the previous install.** It first deletes every file in the manifest, including files you edited, and then writes the new selection. Always pass the full set of categories you want to keep. To update, run `git pull` in the clone and repeat your install command. `node install.js --status` (add `--scope global` for `~/.kiro`) shows whether the install is older than the source.

**Retired skills are moved, not deleted.** Skills that the harness no longer ships go to `.harness-retired-<timestamp>/` in the same directory. Skills you wrote or installed from elsewhere are not touched.

**There is no uninstall command.** To remove an install, delete the files listed in the manifest. Run this in the directory that contains `.kiro` (your project, or your home directory for a global install):

```bash
node -e '
const fs = require("fs"), path = require("path");
const root = path.resolve(process.argv[1]);
const manifest = path.join(root, ".harness-manifest.json");
const { managedFiles, mcpServers = {} } = JSON.parse(fs.readFileSync(manifest, "utf8"));
for (const f of managedFiles) fs.rmSync(path.join(root, f), { force: true });
const mcp = path.join(root, "settings/mcp.json");
if (fs.existsSync(mcp)) {
  const config = JSON.parse(fs.readFileSync(mcp, "utf8"));
  for (const [name, def] of Object.entries(mcpServers))
    if (JSON.stringify(config.mcpServers?.[name]) === JSON.stringify(def)) delete config.mcpServers[name];
  fs.writeFileSync(mcp, JSON.stringify(config, null, 2) + "\n");
}
fs.rmSync(manifest);
' .kiro
```

In `settings/mcp.json` it removes only the servers that the harness added, and it leaves empty directories behind. After removing a global install, choose another default agent with `kiro-cli agent set-default <name>` and clear the model with `kiro-cli settings --delete chat.defaultModel`.

## MCP

The IDE tier writes the curated MCP servers to `.kiro/settings/mcp.json`. The CLI tier does not write an `mcp.json`: its agents carry their own `mcpServers`.

**Cloud workload** includes: terraform, aws-documentation, cloudwatch, aws-ecs (DevOps); aws-pricing, aws-billing-cost-management (FinOps). These run as **on-demand stdio processes** — see below. aws-ecs is the AWS-hosted Amazon ECS MCP Server (preview), reached through a local `mcp-proxy-for-aws` process with `--read-only`; it needs `AWS_REGION` set in the shell.

Full catalog (general / DevOps / FinOps / opt-in incl. brave-search, sentry, time) and config notes: [mcp-reference.md](mcp-reference.md).

**DevOps MCP is on-demand, not resident.** The terraform + AWS servers run as stdio processes the client starts when a tool is actually used, and they exit with the session — nothing shows up in `docker ps` when you are not using them, and there is no HTTP endpoint to secure. Backends are the official AWS `awslabs` servers via host `uvx` at pinned versions, the AWS-hosted ECS server through `mcp-proxy-for-aws` (also pinned, via `uvx`), plus terraform via `docker run -i --rm` on a pinned image. Requires `uv` on the host (`brew install uv`); Docker is needed only for terraform.

This replaced an earlier resident proxy on `:9092`, which existed only to dodge a cold start rather than fix one. The original failure was that **every** devops MCP server died at once: each was a client-spawned `docker run` on an unpinned image, and the first pull took 14–20s — past the MCP initialization timeout. Pinning versions and moving to host `uvx` removes the pull, so warm-cache handshake is **0.5–3.1s** per local server and no proxy is needed. There is deliberately no general-purpose AWS API server either: `awslabs.core-mcp-server` was yanked upstream, and its replacement would add a second mutation path next to the `aws` CLI (Kiro CLI V3 has no built-in `use_aws`).

**General proxy (`--mcp-proxy`, IDE tier).** The general servers can optionally be centralized in one local [mcp-proxy](../../mcp-proxy/README.md) container so multiple clients don't each spawn duplicates, turning `mcp.json` entries into `{"type":"http","url":"http://localhost:9090/<server>/mcp"}`. The installer auto-provisions it: it checks `docker ps`, runs `docker compose up -d mcp-proxy` when absent, skips when already running, and generates a **workload-filtered `config.generated.json`** so the proxy serves only the backends your active workloads need. It binds to `127.0.0.1` only and is unauthenticated, so don't widen the binding. No Docker → it tells you to install Docker and re-run; daemon down → start it and re-run; `--dry-run` and failures degrade gracefully. Details: [`mcp-proxy/README.md`](../../mcp-proxy/README.md), [MCP reference](mcp-reference.md).

## CLI reference

```
node install.js <tier> [options]

Tiers:
  cli                Install for kiro-cli chat
  ide                Install for Kiro IDE

Options:
  -i, --interactive              Guided interactive install (also the default with no args on a TTY)
  --scope <global|workspace>     Installation scope (default: global for CLI, workspace for IDE)
  --category <list>              Major categories: dev, cloud, ai, data, research, writing (comma-separated; unselected = all)
  --<category>= <list>           Sub-category selection (e.g., --dev=frontend,python; unselected = all subs)
  --<category>-<sub>= <list>     Detail option (e.g., --writing-social=voice; for subs with drill-down only)
  --workload <list|all>          Low-level: comma-separated workload keys or 'all' (legacy surface, merges with categories via union)
  --provider <anthropic|openai|mixed> Model-usage pattern (default: anthropic); writes role models, effort guidance, per-family operating notes, and cross-family priority into installed agents. mixed = Claude tiers for authoring roles + GPT-5.6 (Sol/Terra) for review and audit roles
  --cli-version 3                Accepted for compatibility; the CLI tier is V3-only (2 is rejected)
  --review-backend <kiro|claude|cross> Code review routing (default: claude; cross = Claude+Codex 3-way + cross-review.sh)
  --mcp-proxy                    IDE only: route mcp.json through the general mcp-proxy (:9090) and auto-start that container if not already running
                                 (devops/AWS MCP is unaffected — it runs as on-demand stdio, no container)
  --target <path>                Install to specified directory
  --dry-run                      Preview changes without writing
  --list                         Show category tree
  --status                       Show installation status (installed version + outdated check)
```

## Migrating from profiles

| Old profile | New equivalent |
|-------------|----------------|
| `install.js global` | `install.js cli --scope global` |
| `install.js developer` | `install.js cli --scope workspace --dev=<your languages>` |
| `install.js backend` | `install.js cli --scope workspace --category=dev --dev=rust,python,go` |
| `install.js frontend` | `install.js ide --dev=frontend` |
| `install.js full` | `install.js cli --scope global --category=dev,cloud,ai,data,research,writing` |
