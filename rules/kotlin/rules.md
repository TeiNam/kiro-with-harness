# Kotlin Rules

House conventions, safety rules and current-version facts only.

- Formatting: **ktlint** or **detekt**, official code style (`kotlin.code.style=official`).
- Coroutines: never swallow `CancellationException` — and `runCatching {}` does catch it, so don't wrap suspend calls in it; catch specific exceptions and rethrow cancellation.
- Constants: `const val` (or a top-level / companion `val` for non-primitive values).
- Android secrets: an Android Keystore-backed key with DataStore (or Tink) — `androidx.security-crypto` (`EncryptedSharedPreferences`) is deprecated.
- Network: HTTPS only (block cleartext in `network_security_config.xml`); pin certificates for sensitive endpoints (OkHttp `CertificatePinner`).
- Room/SQLDelight: parameterized queries only.
- Tests: JUnit 6 on the JVM. KMP with AGP 9's `com.android.kotlin.multiplatform.library` uses `androidHostTest` / `androidDeviceTest` source sets.
- Compose: strong skipping is the default since Kotlin 2.0.20 — don't add manual `remember` for lambdas or flag unstable parameters unless the project turned it off.
