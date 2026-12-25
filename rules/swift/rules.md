# Swift Rules

House conventions, safety rules and current-version facts only.

- Formatting: **SwiftFormat** + **SwiftLint** (or the `swift-format` bundled with Xcode).
- Concurrency: Swift 6 strict checking. Swift 6.2 / Xcode 26 app targets default to MainActor isolation — use `@concurrent` or `nonisolated` for background work.
- Secrets: Keychain only, never `UserDefaults`. `.xcconfig` values ship inside the binary — they are not a place for secrets; fetch secrets at runtime.
- Keep App Transport Security on; pin certificates for critical endpoints.
- Tests: **Swift Testing** (`import Testing`, `@Test`, `#expect`) for new tests. Set up in `init`; for teardown use a class or actor suite (`deinit`) — struct suites have no `deinit`.
