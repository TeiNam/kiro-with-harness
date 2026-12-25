# Hook Reference

Kiro IDE hooks are event-driven automations defined as **v1 JSON files** in `.kiro/hooks/*.json`. They trigger on IDE events and run an agent prompt or a shell command.

> **Reference source**: Hook schema and trigger names verified against the official Kiro IDE documentation ([kiro.dev/docs/hooks](https://kiro.dev/docs/hooks/), [What's new in IDE 1.0](https://kiro.dev/docs/whats-new-1-0/)). Verification date: 2026-07-14.
>
> **IDE 1.0 format change**: The v1 JSON format (`.kiro/hooks/*.json`) replaces the legacy `.kiro.hook` / `.hook` format. Legacy hooks show an upgrade badge in the Agent Hooks panel and **do not execute until migrated** (click the badge to convert; the migrated hook activates immediately). The harness installer emits v1 JSON directly, so a fresh harness install needs no hook migration — only hooks you authored under 0.x need the panel upgrade. Legacy `Manual` hooks are replaced by manual steering files (`.kiro/steering/<name>.md` invoked as `/<name>`).

## v1 JSON Schema

Each file is a `{ "version": "v1", "hooks": [ ... ] }` wrapper. The harness ships one hook per file.

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Pre-Write Guard",
      "description": "Pre-write check: file size, secrets, doc location",
      "trigger": "PreToolUse",
      "matcher": "write",
      "action": { "type": "agent", "prompt": "..." },
      "enabled": true
    }
  ]
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Identifier shown in the Agent Hooks panel / telemetry |
| `description` | No | Documentation only |
| `trigger` | Yes | When the hook fires (see triggers below) |
| `matcher` | No | Regex on tool name (PreToolUse/PostToolUse) or file path (file events). Omit to always match |
| `action` | Yes | `{ "type": "agent", "prompt": "..." }` or `{ "type": "command", "command": "..." }` |
| `timeout` | No | Seconds. Default 60. `0` disables. Ignored for agent actions |
| `enabled` | No | Default `true`. Set `false` to skip without deleting |

## Triggers

| Trigger | Fires when | Matcher | Can block? |
|---------|-----------|---------|-----------|
| `SessionStart` | Session begins | — | No |
| `Stop` | Agent completes its turn | — | No |
| `PreToolUse` | Before a tool executes | tool name (regex) | **Yes** (exit 2) |
| `PostToolUse` | After a tool executes | tool name (regex) | No |
| `PreTaskExec` | Before a spec task starts | — | **Yes** |
| `PostTaskExec` | After a spec task finishes | — | No |
| `UserPromptSubmit` | User submits a prompt | — | **Yes** |
| `PostFileCreate` | After the agent creates a file | file path (regex) | No |
| `PostFileSave` | After the agent saves a file | file path (regex) | No |
| `PostFileDelete` | After the agent deletes a file | file path (regex) | No |

For `PreToolUse`/`PostToolUse`, built-in tool categories usable as a matcher include `read`, `write`, `shell`, `web`, `spec`, and `*`. Source prefixes `@mcp`, `@builtin` are matched by regex.

> **Manual hooks removed**: the legacy `Manual` / `userTriggered` trigger no longer exists. Manual invocation is now a **skill** (`/skill-name`) or a **manual steering file** (`.kiro/steering/<name>.md`, `inclusion: manual`, `/<filename>`).

## Installed Hooks (IDE tier)

The IDE tier installs 2 hooks, defined in `scripts/lib/tiers.js` (`IDE_HOOKS`). They are `command` actions that run the same gate scripts as the CLI tier from the workspace `.kiro/hooks/` (`bash .kiro/hooks/<script>`); an IDE command action that exits 2 blocks the tool call. Until v8.0.0 they were agent-prompt actions, which cannot block and add a prompt plus the tool input to the conversation on every call. Per-event agent automations (review-on-stop, capture-lessons, changelog-on-commit) were removed in v2: reviews run on demand (code-reviewer agent, `cross-review.sh`), lessons are left to Kiro Crew when it is used, and the CHANGELOG convention lives in repo steering. (`scripts/validate-counts.js` checks this number against the install plan, so it can't drift silently.)

### pre-write-guard
- Trigger: `PreToolUse`, matcher `write`
- Action: command — `bash .kiro/hooks/pre-write-guard.sh` (timeout 5 s)
- Blocks (exit 2) a write that carries a hardcoded secret (provider key prefixes, `*_PASSWORD`/`*_API_KEY`/`*_SECRET`-style assignments, private key blocks) or a field over 800 lines; passes silently otherwise.

### git-pipeline-guard
- Trigger: `PreToolUse`, matcher `shell`
- Action: command — `bash .kiro/hooks/pre-push-guard.sh` (timeout 8 s)
- Detects whether the shell call is `git push` and whether its target is the default branch (`git symbolic-ref --short refs/remotes/origin/HEAD`, falling back to an existing `main`/`master`; with no refspec the target is the current branch). A push to the default branch is **blocked** (exit 2) with the pipeline spelled out: `git switch -c <type>/<slug>` -> `git push -u origin <branch>` -> `<forge> pr create --fill` -> `<forge> pr merge --squash --delete-branch` (`gh` on GitHub, `gt` on Gitea).
- Exceptions (not blocked): tag-only pushes with no refspec (`git push --tags`), deleting a branch other than the default (`--delete`/`-d`), local-only repos with no remote, and the user explicitly saying "directly to main". Deleting the default branch and `--all`/`--mirror` count as pushes to it. Non-default-branch pushes pass silently.
- The CLI tier runs the same script from `~/.kiro/hooks/` (bypass only when the user launches Kiro with `KIRO_ALLOW_MAIN_PUSH=1`). Policy text: `rules/common/git-workflow.md`.
- Both gates are **best-effort advisory** checks. A shell-permission glob and a token parser cannot catch every bypass (an in-command branch switch like `git switch main && git push`, a subshell `cd`, or git config injection), so the authoritative default-branch protection is the forge's protected-branch rule (GitHub ruleset, Gitea protected branches). The gates raise the cost of an accidental direct push; they are not a hard security boundary. (A 3-way cross-review confirmed this ceiling, which the script's `ponytail:` comment also records.)

## Adding or Disabling Hooks

- **Disable**: set `"enabled": false` in the hook file, delete the `.json` file from `.kiro/hooks/`, or drop the relevant workload from your install command.
- **Add a custom hook**: create a `.kiro/hooks/<name>.json` file following the v1 schema above, or use the Command Palette → "Kiro: Open Kiro Hook UI" → describe in natural language.

> **CLI tier note**: the CLI tier targets Kiro CLI V3 only. It installs 2 CLI hook scripts as deterministic gates (`exit 2`), run by 2 PreToolUse gate hooks — standalone `~/.kiro/hooks/pre-write-guard.json` / `pre-push-guard.json` (v1 schema, `PreToolUse` trigger, matchers `write`/`shell`). Global hook files run for every agent and sub-agent session, so the gates no longer depend on the orchestrator profile. Agents carry no inline `hooks` field; the CLI 2.x camelCase embedded format is gone:
>
> | Script | matcher | Blocks on |
> |--------|---------|-----------|
> | `pre-write-guard.sh` | `write` (`fs_write`, `fs_append`, `str_replace`, `delete_file`, `code`) | hardcoded secrets, content over 800 lines in any one field (scans every string in the tool input, nested ones included, except paths, `command`, and the `oldStr` being replaced) |
> | `pre-push-guard.sh` | `shell` (`execute_bash`, `execute_pwsh`) | any `git push` in the command that updates or deletes the default branch: every sub-command (`;`, `&&`, `\|\|`, `\|`, backticks, `bash -c`/`eval` strings) is checked, and `--all`/`--mirror` and `-c remote.<r>.push=` count. Judged in the directory from `git -C`, an earlier `cd <dir>`, or the tool call `cwd`; a runtime path such as `cd $PWD` is ignored. Bypass: the user launches kiro-cli with `KIRO_ALLOW_MAIN_PUSH=1` (a prefix on the command does not reach the hook) |
>
> `cross-review.sh` is **not** a hook — it is an on-demand script (see below), so it is not counted here.

## On-demand 3-way cross-review (`--review-backend cross`)

Installing with `--review-backend cross` adds `cross-review.sh` under `.kiro/hooks/` (both tiers). It is an **on-demand command**, not an automatic hook — not every change needs a 3-way review, so it never runs on its own.

- Run `bash .kiro/hooks/cross-review.sh` (optionally `--base <branch>`) to cross-check uncommitted changes with **Codex** (`codex review --uncommitted`, which reads the git worktree directly — no code passed as a shell argument; the review model is deliberately not pinned, so the local CLI default keeps working when a specific model is unavailable or renamed) and **Claude Code** (`claude -p --permission-mode plan`, fed the diff including new files via stdin; in plan mode it only reads files and does not edit them or run commands). Kiro then synthesizes a Kiro + Claude + Codex review.
- Diff-guarded: exits silently when there are no changes. Each external CLI degrades gracefully when it is not installed or fails. Codex's progress log (stderr, hundreds of lines) shows only its last lines, and only on failure.
- For an agent-driven review that includes synthesis, delegate to the `peer-reviewer` agent (same 3-way, with narrative synthesis).
