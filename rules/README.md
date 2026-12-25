# Rules

`rules/` holds the steering the installer writes. It is not loaded from here directly.

| Path | Installed as | When |
|---|---|---|
| `common/minimal-core.md` | always-on steering (`~/.kiro/steering` for the CLI, `.kiro/steering` for the IDE) | every install |
| `common/ponytail.md` | always-on steering, same places | every install |
| `common/git-workflow.md` | not installed — the policy text that the push gate, `docs/*/hook-reference.md` and `plugins/` point to | — |
| `<language>/rules.md` | IDE `fileMatch` steering (`.kiro/steering/<language>-rules.md`), loaded only while a matching file is in context | IDE installs with that language workload |

Language files carry only what the current models would not do on their own: house conventions (uv for Python, the formatters and linters a project is expected to run), safety rules (path containment, `unsafe` justification, taint mode), and facts newer than the models' training (Zod 4, Go 1.22+ idioms, JUnit 6, FluentAssertions licensing). Every line is injected each time a matching file is open, so keep each file short and add a line only when the model gets it wrong without it.

The language list and `fileMatch` patterns live in `LANG_RULES` in `scripts/lib/tiers.js`.
