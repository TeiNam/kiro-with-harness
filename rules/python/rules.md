# Python Rules

House conventions and safety rules only — general Python practice is left to the model.

- **uv for everything.** Environments, dependencies, tools and Python itself go through uv (`uv add`, `uv sync`, `uv run <cmd>`, `uvx <tool>`, `uv python install`) — never bare `pip`, `pipx`, `poetry`, `pipenv`, `conda`, `virtualenv` or `python -m venv`.
- One-off script needing a package: `uv run --no-project --with <pkg> python script.py` (`--no-project` keeps uv from creating a lockfile in the project you stand in).
- A project on another tool: propose the move first (`uvx migrate-to-uv` for Poetry, Pipenv, pip-tools and pip; `uv init` + `uv add` for PDM or Conda) and change nothing until the user agrees.
- Formatting and lint: **ruff format** and **ruff check** (with `I` rules for import order) — no black or isort.
- Tests: `uv run pytest` (coverage: `uv run pytest --cov`).
- Dependency audit: commit `uv.lock`; in CI run `uv export --format requirements-txt --no-hashes --no-emit-project | uvx pip-audit -r /dev/stdin`. A bare `uvx pip-audit` audits the tool environment, not the project.
- Path from user input: resolve and check containment — `base = Path(base_dir).resolve(); p = (base / name).resolve(); if not p.is_relative_to(base): raise ValueError`. A `str.startswith` check lets `/base2` through.
- Never `pickle.loads` / `yaml.load` untrusted data (`yaml.safe_load`), never `subprocess` with `shell=True` on user input.
- SQLAlchemy 2.x: `session.get(Model, id)` — `Query.get` is legacy.
