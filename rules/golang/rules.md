# Go Rules

House conventions, safety rules and post-1.22 idioms only.

- **gofmt** and **goimports** are mandatory; `go vet ./...` and `golangci-lint run` before review.
- Tests with the race detector: `go test -race ./...`. Security scan: `govulncheck ./...` and `gosec ./...`.
- Current idioms (Go 1.22–1.25+; current stable is 1.27): loop variables are per-iteration (no `v := v` copies); `wg.Go(func() { ... })` instead of `wg.Add(1)` + `defer wg.Done()`; benchmarks use `for b.Loop() {}` instead of `b.N`; run `go fix ./...` after upgrading.
- File access under a base directory from user input: `root, err := os.OpenRoot(baseDir)` then `root.Open(userPath)`; at minimum reject `!filepath.IsLocal(userPath)`. `filepath.Join` + `strings.HasPrefix` is bypassed by symlinks.
- Check every error, including `srv.Shutdown(ctx)`.
