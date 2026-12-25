# TypeScript / JavaScript Rules

House conventions only — general TS/JS practice is left to the model.

- E2E tests use **Playwright**; delegate generation and runs to the `e2e-runner` agent.
- Zod 4: use top-level format schemas (`z.email()`, `z.url()`, `z.uuid()`) — `z.string().email()` is deprecated.
- Validate request bodies and params at the API boundary with a schema; never trust client input.
- Security review of auth, payments or user-supplied HTML: hand off to the `security-reviewer` agent.
