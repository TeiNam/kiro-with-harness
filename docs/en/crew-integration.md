# Kiro Crew and the harness

Kiro Crew is a self-hosted agent runtime from the Kiro team. It keeps chats, memory, schedules, and messaging channels, and it drives kiro-cli over the Agent Client Protocol. Its default harness is **KAS**, the kiro-cli V3 engine, so the harness's V3 agents run there without conversion. `kiro-cli crew` installs and launches it ([Quick start](https://kiro.dev/docs/crew/)).

Everything below was measured on 2026-12-24 with Kiro Crew 0.16.1 and kiro-cli 3.14.0, after `node install.js cli --scope global`. Where a statement comes from Crew's code rather than a live run, it names the module under `kiro_crew/`.

## What carries over

| Harness asset | In a Crew chat |
|---|---|
| Agents in `~/.kiro/agents/` | Pick one with `/agent <name>` or the agent chip, or name it in `spawn_run`. `kirocrew agent validate` reports 0 problems for all of them. |
| Agent `model` pin | Honored. A chat on `kiro-cli` runs `claude-opus-5.5`. Crew's own agents use `auto`, which resolves to `chat.defaultModel`, and the global install sets that to `claude-opus-5.5`. |
| Global steering (`~/.kiro/steering`) | Loaded for every agent, including Crew's default `kirocrew` agent. |
| Skills (`~/.kiro/skills`) | Harness agents get them (84 skills in the probe). Crew's default agent reads only `~/.kiro/crew/skills` unless you add `~/.kiro/skills` under **Settings → Skills → Extra skill paths**. The harness leaves this Crew setting at its default. |
| Sub-agents | A harness agent in Crew keeps `invoke_sub_agent` for the harness specialists, and Crew adds its own tools to it (`spawn_run`, cron, memory, artifacts). |
| Gate hooks (`~/.kiro/hooks`) | Crew does not read `~/.kiro/hooks/*.json`. See [Gate hooks](#gate-hooks). |

## What the harness changes for Crew

**No `permissions.policies` presets.** Crew's KAS projection drops a `policies` bundle *and every allow rule beside it* (`acp/kas_permissions.py`, `parse_user_permissions`), and a session on such an agent starts with "sets permissions.policies, which this backend does not receive". Before this change, the eight global agents carried `policies: ["read-only-shell"]`, so in Crew every tool call of theirs asked first. Their explicit `rules` already listed the read-only commands, so the preset was removed and the orchestrator gained the `rustup` queries the preset used to cover. Running Crew's projection over all 33 agents now drops no rule. `test/cli-v3.test.js` fails if a `policies` preset comes back.

**Gate scripts Crew can import.** Crew imports executable `*.sh` files from `~/.kiro/hooks` into its own agents. It reads `# event:` and `# matcher:` from the first five lines of each file, and a script without them is attached to every tool (`agent_materialization/kiro_hooks.py`). The installer now writes `pre-write-guard.sh` and `pre-push-guard.sh` as mode 755 with `# event: preToolUse` and the same matcher as their JSON hook (`write`, `shell`). `cross-review.sh` stays non-executable, because without a header Crew would run it on every tool call. Crew picks the hooks up when it rebuilds its agent files at gateway start. When the desktop app runs the gateway, restart it from **Settings → About → Restart gateway**; `kirocrew restart` refuses in that case.

**Orchestrator guidance.** The `kiro-cli` prompt has an "Under Kiro Crew" section. Specialist work that finishes inside the turn stays on `invoke_sub_agent`. `spawn_run` is for work that outlives the turn, runs in the background, or needs its own `cwd` or worktree. Scheduled work goes to Crew cron, and Crew's lessons replace `lessons-learned` in that workspace.

## Gate hooks

| Agent in a Crew chat | `pre-write-guard` / `pre-push-guard` |
|---|---|
| Crew's own agents (`kirocrew`, `kirocrew-worker`, the conductors) | Run, through the import above, after a gateway restart |
| Harness agents (`/agent kiro-cli`, a specialist started with `spawn_run`) | **Do not run** |
| Any agent in plain `kiro-cli` | Run, from `~/.kiro/hooks/*.json` |

The second row is a known gap. The probe asked each agent to write a file containing a fake GitHub token. Plain kiro-cli blocked it with `pre-write-guard BLOCKED`. Before the import change, Crew wrote the file under both `kirocrew` and `kiro-cli`. Crew runs a custom agent's hooks only from that agent's own `hooks` field, and the harness keeps its agents free of inline hooks: inline hooks would run twice in plain kiro-cli and would stop Crew from offering those agents as KAS sub-agents. In a Crew chat on a harness agent, the orchestrator prompt and the `minimal-core` steering still tell it not to write secrets or push to the default branch, and server-side branch protection is the real backstop.

## Crew settings the harness leaves alone

The installer does not run `kirocrew config set`. These stay at Crew's defaults:

- `skills.extra_paths` (Crew's default agent does not see harness skills)
- `agent.subagent_light_tier` and `agent.role_models` (no per-role model pins in Crew)
- `agent.default_agent` (new chats use `kirocrew`, and `/agent kiro-cli` switches to the harness orchestrator)

## Check it

```bash
kirocrew doctor                                   # Crew finds kiro-cli 3.x and the gateway
kirocrew agent validate ~/.kiro/agents            # 0 problems
ls -l ~/.kiro/hooks/*.sh                          # both guards are -rwxr-xr-x
# after a gateway restart, Crew's default agent carries both guards:
python3 -c "import json,os;print(json.load(open(os.path.expanduser('~/.kiro/agents/kirocrew.json')))['hooks'].get('preToolUse'))"
```

A chat on `/agent kiro-cli` should start without the "sets permissions.policies" notice.

## Dividing work between Crew and the harness

Crew's sub-agents have limits worth designing around ([Subagents](https://kiro.dev/docs/crew/features/subagents/)):

- Concurrency is sized to the machine, usually 3–32, and excess requests queue.
- Each sub-agent has a 30-minute hard timeout and gets a stall warning after about 2 minutes without activity.
- Sub-agents inherit the main session's approval mode. Under Autopilot their tool calls are auto-approved, and denied commands and sensitive-path blocks still apply.

| Send to Crew | Why |
|---|---|
| Recurring work (cron), heartbeat monitoring, webhooks | The harness has no scheduler, and Crew persists across restarts |
| Long unattended multi-step tasks | Crew's task runner checkpoints and retries |
| Work you want to reach from Slack, Telegram, or a phone | Only Crew has channels |
| Wide parallel fan-out | Crew enforces concurrency at runtime |

| Keep in the harness | Why |
|---|---|
| Workload-scoped installs (`--dev=rust`, `--category=cloud`) | Crew has no workload selection |
| Role-based model tiers (Opus/Sonnet/Haiku per agent) | Crew's agents use one `auto` model |
| Cross-family review (`peer-reviewer`, `cross-review.sh`) | Crew's own review runs the same family, so correlated blind spots stay correlated |
| IDE-tier assets and the MCP proxy | Crew is a CLI/gateway runtime with its own MCP handling |

Lessons need one owner per workspace. Crew turns corrections into lessons by itself, and the harness ships a `lessons-learned` skill. Running both against one repository keeps two unreconciled stores.

## Security

- The gateway binds to loopback (`http://localhost:5476`). Reach a remote one over an SSH tunnel, never a public interface.
- `~/.kiro/crew/.env` holds channel tokens at mode 600. Keep it out of git and out of shared snapshots.
- Autopilot auto-approves every tool call in a session, and sub-agents inherit it. With a chat channel attached, anyone who can post in that channel can drive tools, so scope the channel to yourself.
- Review sandbox mode, denied commands, and governance under **Settings → Security** before the first unattended run ([Security](https://kiro.dev/docs/crew/security/)).
