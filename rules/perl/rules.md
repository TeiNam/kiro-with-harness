# Perl Rules

House conventions and safety rules only.

- `use v5.36` or later (`v5.40` adds stable `try/catch` and `builtin::true`); subroutine signatures instead of unpacking `@_`.
- Lint: `perlcritic --severity 3 --theme 'core || pbp || security' lib/`.
- Taint mode (`-T`) on web-facing scripts; clean `%ENV` (`PATH`, `CDPATH`) before running external commands; untaint with allowlist regexes, never `/(.*)/s`.
- Three-argument `open` only; list-form `system()` (or IPC::Run3) — never a single-string command or backticks with interpolated variables.
