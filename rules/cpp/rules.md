# C++ Rules

House conventions and safety rules only.

- Modern C++ (C++20/23; C++26 where the toolchain supports it). Formatting with **clang-format**.
- Lint: `clang-tidy -p build <files>` with the project's `.clang-tidy` (e.g. `bugprone-*,cert-*,cppcoreguidelines-*,modernize-*`) — not `--checks='*'`, which turns on conflicting style checks.
- Sanitizers in CI: `-fsanitize=address,undefined`; library hardening with `-D_GLIBCXX_ASSERTIONS` (libstdc++) or `_LIBCPP_HARDENING_MODE` (libc++).
- Tests: `cmake --build build && ctest --test-dir build --output-on-failure`.
