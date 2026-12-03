# Contributing to Wiki-Forge

Thanks for taking the time to improve Wiki-Forge! This project is a local-first
knowledge-engineering platform: Markdown notes, hybrid retrieval, citations,
academic export, domain packs, and an accessible web UI.

## Before you start

- Read [`README.md`](README.md) and [`ROADMAP.md`](ROADMAP.md).
- Read [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md); it applies to every
  contribution and every project space.
- For anything larger than a small fix, open an issue first so we can agree on
  the scope and the acceptance criteria.

## Requirements

- Node.js 22 (the CI uses Node 22; Node >= 20 is the minimum)
- Python 3.12 (>= 3.11 is the minimum)
- Pandoc, for PDF/DOCX/ingest workflows
- Docker Desktop, optional but required to validate the container images
- Optional: `xelatex`, for thesis PDF export

## Local setup

```bash
npm ci
node scripts/run_pytest.mjs -q tests/python/
npm run dev
```

`npm run dev` starts the Vite UI. Use `npm run dev:all` when you also need the
Node gateway and the API in one command.

## The verification gate

Every pull request must keep the full gate green:

```bash
npm run verify
```

The gate covers:

- docs/wiki projection, command catalog, script registry, Roadmap checks;
- TypeScript typecheck and production build;
- Node tests, Python tests, coverage thresholds, and Playwright E2E;
- generated API/manifest/eval artifacts (`*:check` scripts).

Run focused checks while you work, for example:

```bash
npm run typecheck
npm run test
npx playwright test tests/e2e/accessibility.spec.ts
npm run manifest:check
npm run python-contract:check
```

Do not weaken or skip a check to make a PR pass. If a gate is flaky, open an
issue with the failing command and the relevant log.

## What to change where

- `src/` — application code (frontend, backend gateway, shared contracts).
- `src/backend/wikiforge/` — Python domain service and semantic tooling.
- `scripts/` — automation, exports, generators and validation helpers.
- `tests/` — Node, Python and Playwright tests.
- `docs/` — human documentation. Generated files are marked and must be
  regenerated with their script, never edited by hand.
- `projects/` — demo projects and the generated docs→wiki projection.
- `config/` — default configuration and procedure definitions.

Do not edit generated artifacts directly. Use the matching generator:

```bash
npm run manifest
npm run python-contract
npm run eval:suites
python3 scripts/docs_to_wiki.py
```

## Commit messages and releases

This repository uses [Conventional Commits](https://www.conventionalcommits.org/)
and semantic-release:

- `feat: ...` → minor release
- `fix: ...` → patch release
- `feat!: ...` or `BREAKING CHANGE:` → major release
- `docs:`, `test:`, `ci:`, `chore:` → no release on their own

Keep commits focused. The release workflow generates the changelog, the git tag
and the GitHub Release, then publishes the cosign-signed GHCR images.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Add tests for new behaviour and update the documentation.
3. Run `npm run verify` locally.
4. Open the PR with a clear description, the linked issue, and the commands you
   ran.
5. Keep the PR small enough to review; split large changes into independent
   phases.

CI must be green and a maintainer must approve before merge. Do not force-push
shared branches and do not commit secrets, tokens, local state, or generated
coverage output.

## Security

Do not open a public issue for a vulnerability. Follow the process in
[`SECURITY.md`](SECURITY.md).

## License

By contributing you agree that your contribution is licensed under the MIT
license of this repository.
