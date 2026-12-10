# Contributing

Thanks for helping. This project talks to real vehicles, so the bar for safety is high.

## Before you start

- Search existing issues and pull requests first.
- Open an issue before changing design, the safety layer, dependencies or CI. Small, obvious fixes with a test can go straight to a pull request.
- Compatibility reports for other ISTA+ or E-Sys versions use the [version support template](.github/ISSUE_TEMPLATE/version_support.md).

## Making a change

1. Branch from the latest `main`.
2. Follow [`AGENTS.md`](AGENTS.md): commands, safety invariants and data rules apply to humans too.
3. Keep the change to one topic and add or update tests.
4. Run `ruff check .`, `mypy --platform win32 src` and `python -m pytest -q`.
5. Use Conventional Commits for commits and the pull request title.

## Pull requests

- Open the pull request as ready for review, not as a draft.
- Fill in the template. Tick the risk box if you touch ECU write paths or the safety layer.
- Never attach real VINs, vehicle exports, logs from customer cars, keys or proprietary BMW files. Use synthetic data and redact user names in paths.

## Licence

By contributing you agree that your contribution is licensed under the repository licence (PolyForm Noncommercial 1.0.0).
