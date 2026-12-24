# Model Routing

The harness assigns each agent a model by **capability tier**, not by picking a model by hand for each file. This is a **3-tier** policy, and the tiers are **provider-agnostic**. The same tier maps to a Claude model ID (the default) and to an OpenAI GPT-5.6 model ID. The third install pattern, **`mixed`**, combines the families by function. Claude models handle orchestration and authoring, and GPT-5.6 handles review and audit roles (see [Mixed pattern (Claude authors, GPT-5.6 reviews)](#mixed-pattern-claude-authors-gpt-56-reviews)). The single source of truth is [`scripts/lib/model-policy.js`](../../scripts/lib/model-policy.js).

**The ceiling for agent pins is Opus 5.5.** The harness pins only models that are available on every plan. When a task needs more, escalate within a session in three directions: **inward** (effort), **up** (a Fable 5.2 session on an approved profile), and **sideways** (a different model family). See [More depth: inward → up → sideways](#more-depth-inward--up--sideways).

## Capability Tiers

| Tier | Claude (default) | OpenAI | Default effort | Use for |
|------|---------------|--------|-------------|------|
| **deep-reasoning** (pinned ceiling) | `claude-opus-5.5` | `gpt-5.6-sol` | `high` | Orchestration, architecture, security judgment, root-cause analysis, research synthesis, complex data modeling, long-running autonomous work, open-ended verdicts |
| **balanced** | `claude-sonnet-5.5` | `gpt-5.6-terra` | `high` | Main coding workhorse: code and language review, build-error fixes, refactoring, e2e, documentation |
| **cost-optimized** | `claude-haiku-5.5` | `gpt-5.6-luna` | `medium` | Simple, high-volume, low-judgment work: translation, classification, basic content |

Design principle: **Opus 5.5 orchestrates and reasons, Sonnet 5.5 handles the coding volume, and Haiku 5.5 handles cheap bulk work.** The default tier is `balanced` (Sonnet 5.5). Most agents are coding agents, so every role that is not listed explicitly falls back to balanced.

**Default model.** Agents without a pin (`kiro_default`, Kiro Crew, and built-in sub-agents) use `chat.defaultModel`. If it is not set, the service default, the previous-generation Opus 4.8, applies. The global CLI install therefore runs `kiro-cli settings chat.defaultModel <orchestrator model>` (Anthropic or mixed: `claude-opus-5.5`; OpenAI: `gpt-5.6-sol`). A `--target` install only prints this command.

## Per-Agent Assignment

| Tier | Agents |
|------|----------|
| **deep-reasoning** (`claude-opus-5.5`) | kiro-cli (orchestrator), architect, security-reviewer, deep-researcher, devops, peer-reviewer, tech-fidelity-auditor, doc-clarity-reviewer |
| **balanced** (`claude-sonnet-5.5`) | code-reviewer, refactor-cleaner, all language reviewers (python, rust, go, java, kotlin, cpp, typescript, flutter), database-reviewer, all build resolvers (build-error-resolver, cpp, go, java, kotlin, pytorch, rust), e2e-runner, doc agents (doc-quality-detector, tech-doc-writer, tech-writer-monolith) |
| **cost-optimized** (`claude-haiku-5.5`) | translator-docs, article-writer, content-creator |

Reasons for these splits:
- **kiro-cli is in the ceiling tier.** The orchestrator uses `claude-opus-5.5`, the same model as the reasoning agents. Long autonomous runs, wide parallel sub-agent delegation, and self-verification are what this tier is for. The orchestrator is the single seat with the most leverage, but that leverage comes from effort that you raise when needed and from per-session escalation. It does not come from running at `max` all the time.
- **security-reviewer stays on Opus, and the general code-reviewer uses Sonnet.** Security judgment benefits from deeper reasoning. Routine quality review is Sonnet's strength, and it runs far more often.
- **peer-reviewer stays on Opus.** It coordinates a cross-model second opinion (Kiro + Claude + Codex, three ways) by running Claude Code (`claude -p`) and Codex (`codex`). The round trip is worth its cost only at the top tier.
- **The tech-writing pipeline is split by stage, not as a whole.** Detection (`doc-quality-detector`) and drafting (`tech-doc-writer`, `tech-writer-monolith`) work against a fixed taxonomy or a detection report, so they stay on Sonnet. The fidelity verdict (`tech-fidelity-auditor`) and the clarity verdict (`doc-clarity-reviewer`) are open-ended judgments, and their misses are hard to recover from, so they run on Opus. This matches the companion Claude Code harness.

**Sub-agents run on their own pins.** V3 measurement: when a Haiku session's orchestrator called `architect`, the call ran at the Opus rate. So switching the session model to Fable or GPT does not change the tier of delegated work. Custom orchestrators do not expose the built-in sub-agents (`general-task-execution`, `introspect`, `validation`). Those appear only under `kiro_default`, and they follow the session model.

## More depth: inward → up → sideways

### 1) Inward: raise effort

Same model, larger reasoning budget. The harness defaults are `high` for Opus and Sonnet and `medium` for Haiku. Raise them in sessions that need more:

```bash
# Per-model defaults. The setting replaces the whole object, so put all models in one command (the installer prints it)
kiro-cli settings chat.modelDefaults \
  '{"claude-opus-5.5":{"output_config":{"effort":"high"}},"claude-sonnet-5.5":{"output_config":{"effort":"high"}},"claude-haiku-5.5":{"output_config":{"effort":"medium"}}}'

# GPT-5.6
kiro-cli settings chat.modelDefaults \
  '{"gpt-5.6-sol":{"reasoning":{"effort":"high"}},"gpt-5.6-terra":{"reasoning":{"effort":"high"}},"gpt-5.6-luna":{"reasoning":{"effort":"medium"}}}'

# Raise per session (V3 does not save --effort as a default)
/effort xhigh          # inside the chat
kiro-cli chat --effort max
```

The shared ladder is `low` → `medium` → `high` → `xhigh` → `max`. GPT models also accept `none` (no reasoning). In measurements, `none` got an arithmetic problem wrong. Kiro applies effort **per model** (`chat.modelDefaults`), not per agent, so the single source of truth is the tier (`TIER_EFFORT`).

| Tier | Default effort | Reason |
|------|------|------|
| deep-reasoning, balanced | `high` | In measurements, `max` gave the same results as `high` while using 5 to 17 times the credits and 7 to 22 times the time ([Measurements](#measurements-2026-12-18-kiro-cli-3120)). The 5.5 official guidance also says to use xhigh and max only for tasks where they have a measured benefit. |
| cost-optimized | `medium` | Haiku 5.5's default. On long agent prompts, `low` skips searches and checks and stops early. No tier uses `low`. |

`effort` is **not an agent config field.** The Kiro agent schema has only `model`. The installer prints the exact command but does not change your settings for you.

### 2) Up: Fable 5.2 session (approved Enterprise profiles only)

Claude Fable 5.2 appears only when a Kiro Enterprise admin adds it to the model governance allow list (US region, 6x credits, three times Opus 5.5). Use it for a hard problem that Opus keeps circling even at `max`, for orchestration that plans and judges across several tiers in one place, and for the single final verdict call before an irreversible gate. **Do not pin it to an agent.** On a profile without Fable, the same user's agent stops. For how to open a session, the operating rules (start at effort `high`, finish the task, write a delegation brief), see the [`fable-mode`](../../skills/fable-mode/SKILL.md) skill.

```bash
kiro-cli chat --model claude-fable-5.2                         # new session: pass a handoff summary
kiro-cli chat --no-interactive --agent architect \
  --model claude-fable-5.2 "$(cat brief.md)"                   # one verdict call (--model overrides the agent pin)
```

`architect` is installed with every review backend. `security-reviewer` exists only in a `--review-backend kiro` install.

### 3) Sideways: a different model family

Re-prompting the same family cannot break correlated blind spots. Both share training and failure modes. There are two ways to reach another family:

- **A GPT session inside Kiro:** `gpt-5.6-sol` (all plans) or `gpt-6.2-astra` (Enterprise). This gives you another family's view with the same steering rules, skills, and MCP servers. Use this when the work needs harness context.
- **An independent opinion outside the harness:** the `peer-reviewer` agent (terminal `claude -p` + `codex`), or the on-demand `bash .kiro/hooks/cross-review.sh` with `--review-backend cross`. The installed provider profile sets the order. Anthropic and mixed: Codex first. OpenAI: Claude Code first. Under mixed, the native reviewers already run on GPT-5.6, so review inside the harness is also cross-family.

Kiro's `/review` (Preview) runs only on the default agent and only on Sonnet 5.5. For code written by Claude, it is a same-family check.

When **independence** or **effort** is the goal, hand the work to another family:

| Situation | Why another family beats another same-family sub-agent |
|------|-----------------------------------------------------|
| Adversarial review of code this fleet wrote | Same-family reviewers share blind spots. Changing the family is the only way to break the correlation. |
| Tie-break after two attempts disagree | A third same-family opinion correlates with the first two. |
| Large mechanical edits (rename across N files, codemod) | Saves ceiling-tier context. Check the diff afterward. |
| Second diagnosis when stuck in a loop | A fresh framing works better than re-prompting. |

Keep work inside the harness when it needs steering rules, skills, workload tags, project conventions, tool orchestration (MCP, hooks, sub-agent DAGs), or Korean output. An external CLI starts from zero on all of these.

**Rule: never let an external family be the *only* reader of something that matters.** A finding that only the other family reports still needs checking against the actual code. Findings that both families flag independently are the high-confidence ones. `cross-review.sh` prints this rule at the end of every run.

### Blast radius (what the diff doesn't show)

Before handing a change to either axis, `cross-review.sh` finds the **blast radius**: files that did not change but should be reviewed. It uses two signals:

- **(a) Reverse references.** Files that `require` or `import` a changed module.
- **(b) Co-change.** Files that appear in the same commits in the history. This catches coupling with no import edge, such as a counter in a doc and the file it counts.

Two failure modes, both measured:
- `rg` needs a path argument and `</dev/null`. Without them, it consumes the loop's stdin and silently processes only the first file.
- `git log --name-only -- <path>` also filters the file list by the pathspec. To get co-change, collect the commit hashes first, then read each commit's full file set with `git show`.

The classic catch is **counter and catalog consistency**. If a diff changes a number or a list, open the file that the number comes from. `scripts/validate-counts.js` catches this class of error automatically.

## Measurements (2026-12-18, Kiro CLI 3.12.0)

I ran about 200 headless V3 runs with [`scripts/eval-models.js`](../../scripts/eval-models.js) (method and caveats: [Model evaluation harness](eval-harness.md)). Each run pinned a model in the repository's agent source, and I read the applied model and effort from `session.json` and the credits from stream-json. Credits are Kiro credits, with Auto = 1.0. I excluded runs where the effort did not apply (16 of 94) and runs that hit rate limits.

**Summary first.** On these tasks, current-generation models almost all scored full marks. The difference was in credits and time, not quality. So I did not change the policy (the tier models stay the same). I lowered the default effort from `max` to `high`. I did not assign the new models (Fable, Astra, GPT-6 Luna, Ergo).

**Code review** (`code-reviewer`, 5 planted bugs: SQL injection, off-by-one, authorization bypass, mutable default, swallowed exception):

| Model@effort | Bugs | Credits | Sec |
|---|---|---|---|
| Haiku 5.5 @medium | 5/5 | 0.05 | 20 |
| GPT-6 Luna @medium | 5/5 | 0.16 | 46 |
| Sonnet 5.5 @high | 5/5 | 0.67 | 19 |
| Opus 5.5 @high | 5/5 | 1.31 | 34 |
| Amazon Ergo | 5/5 | 1.98 | 109 |
| GPT-5.6 Terra @max | 5/5 | 5.64 | 185 |
| Opus 5.5 @max | 5/5 | 7.39 | 244 |
| Sonnet 5.5 @max | 5/5 | 8.65 | 370 |
| GPT-5.6 Sol @max | 5/5 | 9.30 | 139 |
| GPT-6.2 Astra @max | 5/5 | 12.30 | 132 |

**Reasoning-heavy code review** (6 bugs that require reasoning: timing comparison, absolute path escape, double-withdrawal race, cache key collision, ReDoS, mixed local and UTC time, plus 1 suspicious line that is actually correct): every model found 6 of 6. No model flagged the suspicious line at high severity or above.

| Model@effort | Credits | Sec |
|---|---|---|
| Haiku 5.5 @medium | 0.09 | 32 |
| GPT-6 Luna @medium | 0.21 | 63 |
| Sonnet 5.5 @high | 0.81 | 25 |
| Opus 5.5 @high | 1.71 | 45 |
| GPT-5.6 Terra @high | 3.22 | 99 |
| Amazon Ergo | 4.59 | 129 |
| GPT-5.6 Sol @high | 7.65 | 90 |
| GPT-6.2 Astra @high | 9.65 | 74 |
| Sonnet 5.5 @max | 13.75 | 545 |

One of the 3 Sonnet 5.5 @max runs hit the 20-minute limit (1202 seconds), so its row averages the other 2 runs. Opus 5.5 @max is left out of the table because none of its 3 runs applied the effort. GPT-6.2 Astra reported about 5 additional findings per run.

**Test repair** (`build-error-resolver`, 8 failing tests plus 9 hidden tests the model could not see, `TZ=America/New_York`): every model passed 10 of 10 visible tests and 9 of 9 hidden tests. The exception was GPT-5.6 Luna, which passed 8 of 9 hidden tests in one run. Sonnet 5.5 @medium: 0.61 credits, 14 seconds. Haiku 5.5: 0.06, 22 seconds. GPT-6 Luna: 0.17, 39 seconds. Ergo: 1.28, 34 seconds. Terra @max: 4.70, 106 seconds. Opus 5.5 @max: 8.01, 249 seconds. Sonnet 5.5 @max: 16.6, 741 seconds.

**Translation** (`translator-docs`, 99 lines Korean to English, keeping headings, tables, code blocks, inline code, and links): every model passed 6 of 6 structure checks. Haiku 5.5: 0.04 credits, 18 seconds. GPT-6 Luna: 0.09, 24 seconds. GPT-5.6 Luna: 0.34, 17 seconds. Ergo: 1.40, 30 seconds. Sonnet 5.5 @max: 12.45, 435 seconds.

**Orchestrator** (`kiro-cli`, a fact question about a pinned commit snapshot, Korean response, no edits): every model answered correctly. Ergo: 1.25 credits, 39 seconds. Sol @max: 3.48, 28 seconds. Sonnet @max: 3.51, 109 seconds. Opus @max: 3.80, 96 seconds. Astra @max: 7.34, 43 seconds. This task did not trigger delegation, so there were no sub-agent calls.

**Platform observations:**
- An agent pinned to a model that is unavailable ends its first request with `runError` ("Agent … is configured to use model 'claude-fable-5.2', which is not available"). It does not fall back. Passing the same model with `--model` gives `InvalidModelError`.
- `--model` overrides the agent pin. A Terra-pinned agent ran on the model given by `--model`.
- Default effort when no user setting exists: Opus 5.5 `medium`, Sonnet 5.5 `high`, Haiku 5.5 `medium`, GPT-5.6 `high`, GPT-6.2 Astra `medium`, GPT-6 Luna `medium`. **Amazon Ergo has no effort setting** (it ignores `--effort`). For Claude, `none` is ignored and the model default applies.
- Some runs ignored the requested effort. With `--effort` alone, 4 of 48 runs did this (Ergo excluded). Even with a workspace setting, 16 of 94 runs stayed at the model default. This seems to happen when the agent pin changes the model. Check `effortLevel` in `session.json`.
- A workspace agent can declare `mcpServers`, and the CLI session still starts. (The Crew 0.15 limit applies only to the Crew backend.)
- Custom agents see the skill catalog (`~/.kiro/skills` and `~/.agents/skills`) without `resources`.
- Running close to 10 concurrent sessions causes rate-limit failures.
- Credit multipliers do not match real cost ratios. On short single responses (about 20K tokens of context), Ergo (1.2x) cost 0.54 credits, more than Opus 5.5 (2.0x) at 0.30. Claude seems to get more benefit from the prompt cache. With long multi-step output, the order changes (orchestrator task: Ergo 1.25 < Opus 3.80).

**Why I did not assign these models.** GPT-6 Luna matched Haiku 5.5 on quality, but it cost 2 to 3 times the credits and took 1.3 to 2.3 times as long. Amazon Ergo matched on quality but cost more credits than Sonnet 5.5 (high or medium). It also has no effort control and is Experimental. GPT-6.2 Astra was the most expensive (about 5 times Opus 5.5 at the same `high`), and it gave no benefit on these tasks. Use it as a cross-family session that keeps harness context. Fable 5.2 is not in this profile, so I could not measure it. On an approved profile, run the same suite with `--models claude-fable-5.2@high`.

## Provider Install and Switching

Choose the model family when you install. The source fleet stays Anthropic-first. Only the installed JSON and Markdown agents are transformed.

```bash
# Claude profile (default)
node install.js cli --scope global --provider=anthropic

# GPT-5.6 profile
node install.js cli --scope global --provider=openai
node install.js ide --provider=openai --dev=frontend

# Mixed profile: Claude authors, GPT-5.6 reviews (native reviewers need --review-backend=kiro)
node install.js cli --scope global --provider=mixed --review-backend=kiro
```

A provider profile changes five things together:

1. Role-tier model IDs (`Opus/Sonnet/Haiku 5.5`, `Sol/Terra/Luna`). Under mixed, the Claude tiers, with the review and audit roles on `Sol` or `Terra`.
2. The printed `chat.modelDefaults` object. It has one entry for each model the provider uses, with that family's field path (`output_config.effort` for Claude, `reasoning.effort` for GPT).
3. A short operating note added to every installed agent, based on **that agent's model**, not on the global flag. Claude-family agents get guidance on planning, self-verification, and the 1M context window. GPT-family agents get guidance on batched tool calls and the 272K-token pricing boundary (1M window, 2x rate above 272K). Haiku 5.5 agents also get the 100K-token boundary (0.06x below, 0.3x above). Under mixed, both kinds of note appear in one install.
4. Cross-family priority. Anthropic and mixed run Codex first, because Claude writes the changes. OpenAI runs Claude Code first.
5. `chat.defaultModel` for the CLI global install (the orchestrator model).

The manifest records `provider`. Check it with `node install.js --status`. To switch a workspace, run the installer again with another provider. Global and workspace installs can use different providers. Content-based deduplication keeps a provider-specific workspace copy where it differs from the global one.

### Mixed pattern (Claude authors, GPT-5.6 reviews)

`--provider=mixed` splits the fleet by function. It does not add a fourth tier column.

- **Roles that produce or change artifacts keep their Claude tier.** Orchestration, architecture, research, infrastructure, coding, build fixes, refactors, e2e, drafting, and translation run exactly as in the default Anthropic install (Opus 5.5, Sonnet 5.5, Haiku 5.5).
- **Review and audit roles run on the GPT-5.6 model of the same tier** (`REVIEW_ROLES` and `ROLE_MODEL_OVERRIDES` in `model-policy.js`):

| Tier | Review and audit roles | Model under mixed |
|------|----------------------|-------------------|
| deep-reasoning | security-reviewer, tech-fidelity-auditor, doc-clarity-reviewer | `gpt-5.6-sol` |
| balanced | code-reviewer, database-reviewer, all language reviewers (python, rust, go, java, kotlin, cpp, typescript, flutter) | `gpt-5.6-terra` |

A reviewer from the same family as the author shares the author's blind spots. Running the reviewers on GPT-5.6 inside Kiro breaks that correlation. They also keep the steering rules, skills, MCP servers, and hooks that an external CLI would not have.

Two roles stay on Claude on purpose. `peer-reviewer` coordinates external opinions instead of issuing a verdict, and it already gets the GPT view through Codex. `doc-quality-detector` scans the input document before drafting, so it belongs with the authoring roles. A test fails if a new `*-reviewer` or `*-auditor` agent is missing from `REVIEW_ROLES`.

The native `*-reviewer` agents are installed only with `--review-backend kiro`. With `claude` or `cross`, reviews go to `peer-reviewer`, and the installer prints a note saying so. `tech-fidelity-auditor` is not a `*-reviewer`, so it runs on Sol under any backend.

Cost compared with the default Anthropic install: balanced reviewers move from Sonnet 5.5 (1.3x credits) to Terra (2.2x). The Opus-tier judges move from 2.0x to Sol (4.4x). Other roles keep their Claude rate. In the measured review task, Terra @high cost about 4 times the credits of Sonnet @high.

`scripts/apply-model-policy.js` remains a maintenance tool for deliberately repinning the repository's source assets. It is not the normal provider switch, because source validation intentionally expects the Anthropic-first baseline.

Check source consistency at any time:

```bash
node scripts/validate-models.js   # or: npm run validate:models
```

## Model Identifier Caveat (read before pinning)

Kiro checks the `model` value against the IDs that its model service returns. **In CLI V3, an ID that is not available does not fall back.** The agent's first request fails. A wrong string breaks the agent instead of quietly running it on another model.

- The harness uses Kiro's **dotted** notation: `claude-opus-5.5`, `claude-sonnet-5.5`, `claude-haiku-5.5`.
- Anthropic's API IDs use **hyphens**: `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`, `claude-fable-5-2`. On Bedrock, Sonnet 5.5 and Haiku 5.5 are called through `us.`, `eu.`, or `global.` inference profiles. These IDs belong in application code (see the `claude-api` and `aws-bedrock` skills), not in Kiro agent files.
- Kiro's OpenAI identifiers are `gpt-5.6-sol`, `gpt-5.6-terra`, and `gpt-5.6-luna` (all plans), `gpt-6.2-astra`, and `gpt-6-luna` (Enterprise).
- **Do not pin session-only models.** `SESSION_ONLY_MODELS` lists Fable 5.2 and 5.1, GPT-6.2 Astra, GPT-6 Luna, Amazon Ergo, and Grok 4.7 (2.7x, 5.4x above 200K tokens, 500K context, not measured by the harness). Tests check that the policy IDs and all agent sources avoid this list.
- **Confirm each identifier with `kiro-cli chat --list-models` (or `/model`) before you depend on it.** To change a tier, edit `TIERS` in `model-policy.js` and run the applier again.

## Kiro Availability

Based on the Kiro model docs dated 2026-12-14 and `kiro-cli chat --list-models` checked on 2026-12-18:

| Model | Kiro status | Context / credits | Harness |
|------|----------|------------------|------|
| `claude-opus-5.5` | Active, all paid plans | 1M; 2.0x | deep-reasoning pin and default model |
| `claude-sonnet-5.5` | Active | 1M; 1.3x | balanced pin |
| `claude-haiku-5.5` | Active (GA 2026-11-04) | 1M; 0.06x up to 100K tokens, 0.3x above | cost-optimized pin |
| GPT-5.6 Sol / Terra / Luna | Active, all plans | 1M; 4.4x / 2.2x / 0.6x up to 272K tokens, double above | `openai` and `mixed` pins |
| Claude Fable 5.2 | Active, Enterprise with model governance approval, US only | 1M; 6x | Session only (`fable-mode`) |
| GPT-6.2 Astra | Active, Enterprise limited preview | 1M; 7.2x (14.4x above 272K) | Session only (cross-family) |
| GPT-6 Luna | Active, Enterprise limited preview | 1M; 0.2x (0.4x above 272K) | Session only. Not assigned. |
| Amazon Ergo | Experimental, Pro and above | 1M; 1.2x; no effort setting | Session only. Not assigned. |
| Claude Opus 4.8 | Active (previous generation) | 1M; 2.2x | Not used. It is the service default, so set `chat.defaultModel` to override it. |

The Codex axis (`peer-reviewer` and `cross-review.sh`) does not pin a model. It uses the default model of the local Codex CLI. Experimental models can change, so confirm the IDs again after each Kiro update.

## Hook → Tier Guidance

IDE hooks (`.kiro/hooks/*.json`, v1 format) trigger agent actions with `askAgent` prompts. The v1 hook schema has **no model field per hook**, so an action that a hook triggers runs on the current session's model. Choose the session model to fit the kind of hook work:

| Hook | Nature | Suitable tier |
|----|------|-----------|
| pre-write-guard | Checks size, secrets, and document location | cost-optimized or balanced |
| git-pipeline-guard | Gate on pushes to the default branch | cost-optimized or balanced |

For heavy review that must run on a specific tier regardless of the session model, do not rely on the session model. Delegate from the hook prompt to a named agent instead (for example, `security-reviewer` for a security pass).

## OpenAI GPT-5.6 (all plans)

All three GPT-5.6 variants are selectable in Kiro:

- **Sol** (`gpt-5.6-sol`, 4.4x credits): hardest long-horizon reasoning, refactors, and terminal workflows.
- **Terra** (`gpt-5.6-terra`, 2.2x): routine multi-step development and the balanced workhorse.
- **Luna** (`gpt-5.6-luna`, 0.6x): high-frequency work where speed and credits matter.

All three have a 1M context window (requests above 272K tokens cost double). All three support `reasoning.effort` from `none` to `max`. The Kiro default is `high`. Install with `--provider=openai`. Do not run the source policy applier for normal workspace switching. GPT-6.2 Astra and GPT-6 Luna (Enterprise) may not appear on every profile, so they are not in the provider profiles. Choose them in a session instead.
