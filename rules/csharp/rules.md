# C# Rules

House conventions and current-ecosystem facts only.

- Enable nullable reference types; explicit access modifiers on public and internal APIs.
- Formatting and analyzer fixes with `dotnet format`.
- Assertions: **Shouldly** or **AwesomeAssertions** — FluentAssertions v8+ needs a paid commercial license (v7 stays Apache-2.0).
- Log an exception once, at the boundary that handles it — not log-and-rethrow at every layer.
