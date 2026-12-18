# Model Evaluation Harness (`scripts/eval-models.js`)

This script runs models on Kiro CLI against harness role tasks and grades them with fixed rules. Use it when the model lineup or the Kiro version changes, or when you repeat the same measurements on another profile (for example, an Enterprise profile where Fable 5.2 is approved). The summary of results is in [Model routing → Measurements](model-routing.md#measurements-2026-12-18-kiro-cli-3120).

**This runs against the paid service.** Each run uses credits, so do not add it to `npm test`.

## What it does

1. Creates a new temporary workspace for each run and copies the fixtures from `evals/models/<suite>/`.
2. Copies the repository's agent source into a `eval-<name>` workspace agent and pins the model under test. It bakes in the same provider operating notes that the installer uses.
3. Runs `kiro-cli chat --no-interactive --agent-engine v3 --output-format stream-json --agent <agent> --model <model> [--effort <level>]`. The engine is pinned because, with no setting, `--no-interactive` runs on V2 (`kiro-cli chat --help`). The effort is also written to `chat.modelDefaults` in the workspace `.kiro/settings/cli.json` (see the caveats below).
4. Reads the credits, tool calls, and final response from stream-json. It reads the model and effort that were **actually applied** from the session's `session.json`.
5. Scores each run with the suite's grader. It writes `results.jsonl` and `summary.md`.

## Suites

| Suite | Role (agent) | Scoring |
|---|---|---|
| `effort` | Probe agent | For each model × effort level (`default`, `none`, `low` to `max`): whether it was accepted, the applied value, and credits. One arithmetic question. |
| `platform` | Probe, `kiro_default`, `kiro-cli` | Pinning a model that is not available, MCP declarations in workspace agents, the model that sub-agents use, the list of visible sub-agents |
| `review` | `code-reviewer` | Recall of 5 planted bugs (SQL injection, off-by-one, authorization bypass, mutable default, swallowed exception) by location (±4 lines), extra findings reported, no edits |
| `review-hard` | `code-reviewer` | 6 bugs that need reasoning to see (timing comparison, absolute path escape, double-withdrawal race, cache key collision, ReDoS, mixed local and UTC time), plus 1 suspicious line that is correct (measures false positives) |
| `fix` | `build-error-resolver` | After repairing failing tests, the visible tests pass. Also 9 hidden tests pass (the model cannot see them, `TZ=America/New_York`). Checks whether the tests were tampered with, and the size of the src changes. |
| `translate` | `translator-docs` | For Korean to English translation: keeps headings, table rows, code blocks, inline code, and links. Checks for leftover Korean. |
| `orchestrate` | `kiro-cli` | Correct answers to fact questions about a pinned commit snapshot (agent count, pin list, `modelEffortDefaults('mixed')`), Korean response ratio, no edits, tool batching |

## Running

```bash
# Model × level matrix (if effort is omitted, all 7 levels)
node scripts/eval-models.js --suite effort --models claude-opus-5.5,gpt-5.6-sol,amazon-ergo

# Role tasks: fix the level with id@effort. If you omit it, --effort is not added (user default → model default)
node scripts/eval-models.js --suite review-hard \
  --models claude-sonnet-5.5@high,claude-opus-5.5@high,gpt-5.6-terra@high \
  --runs 3 --concurrency 3 --out /tmp/eval/review-hard

# Pin the commit for orchestrator fact questions so the answers do not change when the working tree changes
node scripts/eval-models.js --suite orchestrate --models claude-opus-5.5@high --runs 2 --ref <커밋>

# See what would run, without running it
node scripts/eval-models.js --suite fix --models claude-haiku-5.5 --runs 3 --dry-run
```

You can also run it with `npm run eval:models -- <인자>`.

## Caveats

- **Some runs do not apply the effort.** In the 2026-12-18 measurements, with only the `--effort` flag, 4 of 48 runs (Ergo excluded) kept the model default. Even with the workspace setting, 16 of 94 runs did. This seems to happen when the agent pin changes the model. The summary leaves two kinds of runs out of the averages and marks them `(+N excluded)`: runs where the requested effort differs from `effortLevel` in `session.json`, and runs where it cannot be checked because `session.json` was not found. Only `amazon-*` models, which have no effort setting, are exempt. Check `appliedEffort` in `results.jsonl`.
- **Rate limits.** Running close to 10 concurrent sessions fails with "You're sending requests faster than your rate limit allows". For one suite, use `--concurrency 3` or lower. These failures are also excluded from the averages.
- **Ceiling effect.** Current-generation models scored full marks on most of these fixtures. The differences in credits and time carry more information than the scores. To tell models apart, add harder fixtures.
- **Session records accumulate.** Each run leaves a session in `~/.kiro/sessions/`. The sessions are under the temporary workspace paths, so they do not mix with the project session list. The temporary workspaces (0.1 to 5 MB per run) are not deleted either. The `ws` path in `results.jsonl` lets you trace the grading afterward.
- **Agent copies are identical to the source.** They do not get the provider operating note (the provider-profile block) that the installer appends. What is measured is the repo agent prompt plus the model pin.
- A model that is not available (for example, `claude-fable-5.2` on a profile without Fable) is recorded with `status=null` and `InvalidModelError` or `runError`.

## Adding a suite

Add `{ timeoutMin, setup(ws, item, opts), grade(ws, ctx, r) }` to `SUITES` in `scripts/eval-models.js`. `setup` installs the fixture and returns `{ agent, prompt, ... }`. `grade` returns `{ score, ... }`. For a review-type task, call `makeReviewSuite(dir, bugs, decoys)` and supply only the fixture directory (`base/` and `change/`) and the regular expressions for the bug locations. Put fixtures in `evals/models/<suite>/`. `npm test` runs only `test/`, so fixture tests that fail on purpose do not get mixed in.
