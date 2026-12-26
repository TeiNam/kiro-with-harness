# Development

## Project structure

```
├── install.js                  # Tier × workload installer
├── scripts/lib/
│   ├── categories.js           # Category tree (3-tier) and CLI flag parser
│   ├── workloads.js            # Workload catalog and classification
│   ├── select-assets.js        # Asset selection engine + review-backend filter
│   ├── tiers.js                # CLI/IDE install planners
│   └── tag-assets.js           # Workload tagging
├── rules/                      # Steering source (common + per-language)
├── agents/
│   ├── cli/                    # CLI agents (global + workspace)
│   ├── ide/                    # IDE agents (Markdown)
│   └── AGENTS.md               # Agent collaboration guide (not installed; the orchestrator prompt carries the same rules)
├── skills/                     # Skill packages (workload-tagged)
├── plugins/
│   ├── catalog.json            # Claude-plugin → Kiro asset bridge catalog (SSOT)
│   └── README.md               # Per-plugin verdicts and porting rules
├── mcp-configs/                # MCP server configurations
├── scripts/                    # Validation utilities (validate-agents.js, validate-models.js, validate-counts.js) + model evaluation (eval-models.js)
├── evals/models/               # eval-models.js fixtures (review, repair, translation tasks)
├── docs/                       # Guides (English + Korean)
└── .kiro/                      # This project's own Kiro config
```

## Checks

```bash
npm ci      # only the test suite needs a dependency (fast-check)
npm test    # validate-agents → validate-models → validate-counts → node --test
```

`validate-counts.js` compares the numbers written in the READMEs and `docs/` with the actual assets, so update both together. The working rules for this repository (bilingual docs, version bumps, changelog, IDE and CLI agent sync) are in [`repo-conventions.md`](../../.kiro/steering/repo-conventions.md) (Korean).

## Ponytail injection

**Ponytail injection:** The lazy senior dev principle (from `rules/common/ponytail.md`) is pre-injected into **every** agent definition in this repo — into the `prompt` field for CLI agents and the body for IDE agents — so installs carry it verbatim. This is unconditional: the harness keeps ponytail as its single organizing principle with no counter-logic, so all roles (including subagents) inherit it even when global resource inheritance is disabled (`kiro-cli settings chat.disableInheritingDefaultResources true` — recommended for isolated workspaces), which is precisely when steering-only delivery fails to reach subagents. Roles whose deliverable is exhaustive or procedural (security audit, e2e coverage, research citations) resolve the tension inside the principle itself: the injected brief ends with a review-lens clause (consolidated findings, not omitted ones) and "Never lazy about … anything explicitly requested", which forbids skipping mandated procedure. The injection is idempotent; `node scripts/apply-ponytail.js --list` shows the applied roles (the exempt list is empty by policy). To reapply after editing the wording, reset the agent files and re-run. The SSOT is `scripts/apply-ponytail.js` (`BRIEF`, plus an intentionally empty `EXEMPT`); `test/ponytail.test.js` enforces both the full coverage and the empty exempt table.
