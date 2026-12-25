# PHP Rules

House conventions and safety rules only.

- Follow **PER Coding Style 3.0** (supersedes PSR-12); `declare(strict_types=1);` in application code.
- Formatting with PHP-CS-Fixer or Laravel Pint; static analysis with PHPStan or Psalm; keep the commands as Composer scripts so CI runs the same ones.
- Secrets from environment or a secret manager, never committed config. Run `composer audit` in CI.
- Passwords: `password_hash()` / `password_verify()`. Regenerate the session ID after login and privilege changes; CSRF protection on state-changing requests.
