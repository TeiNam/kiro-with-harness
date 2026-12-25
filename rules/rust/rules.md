# Rust Rules

House conventions and safety rules only.

- `cargo fmt` before committing; `cargo clippy -- -D warnings` (warnings are errors).
- No `unwrap()` / `expect()` in production paths — use `Result` and `?`; `thiserror` for library errors, `anyhow` (with `use anyhow::Context;` and `.with_context(...)`) for applications.
- Every `unsafe` block carries a `// SAFETY:` comment stating all invariants it relies on; never use `unsafe` to get around the borrow checker.
- Dependency checks: `cargo audit` (CVEs) and `cargo deny check` (licenses, advisories); `cargo tree --duplicates` for version sprawl.
