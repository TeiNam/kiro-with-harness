# Creating Custom Skills

A skill is a package that follows the Agent Skills standard. It gives Kiro task-specific procedures and reference material. At session start, only each skill's name and description go into the catalog. Kiro loads the body when a request matches the description (progressive loading). This guide covers how to create a new skill and register it in the harness.

## Skill Structure

```
skills/
└── my-skill/
    ├── SKILL.md          # Required: main skill file
    └── sub-topic.md      # Optional: reference file linked from SKILL.md
```

The minimum requirement is a single `SKILL.md` file in a named directory under `skills/`. The directory name and the `name` in the frontmatter must match (Agent Skills spec).

## SKILL.md Format

```markdown
---
name: my-skill
description: >
  What the skill does and when to use it (trigger). Kiro matches this description against the request to choose the skill.
origin: custom
workloads: [cloud]      # one or more workload keys; [core] installs everywhere
---

# Skill Name

## When to Use

- Scenario 1
- Scenario 2

## Guidelines

Procedures, checklists, code examples, etc.
```

Keep SKILL.md under 500 lines. If it is longer, split the content into reference files and link to them from SKILL.md, one level deep (Anthropic skill authoring guidance). `fastapi-backend-best-practices` and `vite-patterns` are examples.

**What to make into a skill.** Generic knowledge that a 5.5-generation model already has, such as language idioms or REST design principles, does not need a skill. In v5.0.0 we removed 72 such skills. Put in a skill the things the model cannot know by itself: team or harness conventions, approval and rollback procedures for risky work, and facts that change with versions.

## Registering a Skill

Skills are selected by their `workloads:` frontmatter. **There is no manifest to edit.**

- The installer selects a skill when its `workloads:` overlaps the active workloads (`--workload ...`). `core` is always installed.
- Valid workload keys: see the category table in the [Installation guide](profile-guide.md#categories) (python, rust, …, cloud, frontend, mongodb, dynamodb, writing, ai-agent, …).
- Without frontmatter, the `scripts/lib/tag-assets.js` heuristics fall back to a best-guess classification. Explicit tags are preferred. To re-tag in bulk, run `node scripts/lib/tag-assets.js`.
- **The CLI tier** places the skill directory as-is, with reference files, at `~/.kiro/skills/<name>/`. **The IDE tier** places it at `.kiro/skills/<name>/` in the workspace. In both tiers you can call the skill directly with `/skill-name`.

### Install and verify

```bash
node install.js ide --workload cloud --dry-run   # preview which skills are selected
node install.js ide --workload cloud             # install
```

## Best Practices

- One skill per domain concept. Do not mix different frameworks in one skill.
- Include concrete code examples, not only abstract guidelines.
- Add checklists where they apply.
- Keep the skill language-agnostic where possible, or state the target language clearly.
- Use tables for quick-reference mappings.
- Put the trigger at the start of the description. Smaller models choose a skill by the first sentence of its description.
- Test the skill by calling it with `/skill-name` in Kiro chat, and check that it gives useful context.
