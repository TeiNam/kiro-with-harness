# Java Rules

House conventions and current-version facts only.

- Formatting: **google-java-format** or Checkstyle (Google or Sun style).
- Tests: **JUnit 6** (Jupiter API, Java 17+). Testcontainers 2: modules moved packages and dropped the self-type generic — `new PostgreSQLContainer("postgres:18")` from `org.testcontainers.postgresql`.
- Dependency scanning: OWASP Dependency-Check or Snyk; audit transitive deps with `./mvnw dependency:tree` or `./gradlew dependencies`.
- Compiler level: `maven.compiler.release` (Maven) or `java.toolchain.languageVersion` (Gradle), not source/target.
