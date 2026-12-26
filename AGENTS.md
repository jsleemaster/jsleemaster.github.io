# AGENTS.md

This file is the shared contract for Codex, Claude Code, and other coding agents working in this repository.

## Output-only Repository

This repository is the published GitHub Pages output of the private `resume-source` repository (see `AUTOGEN_NOTICE.md`). `resume-source/scripts/publish-public.mjs` replaces `wiki/` and rewrites `AUTOGEN_NOTICE.md` on every publish.

- Do not edit generated content here (`wiki/`, `AUTOGEN_NOTICE.md`). Make the change in `resume-source` and publish again.
- The old `resume/`, `career/`, `projects/`, `job-templates/`, `wiki-preview/` folders were removed on 2026-12-10 at the owner's request. Do not restore them. `README.md` is a short pointer to `/wiki/`.
- `/portfolio/` is the exception: it is built from `portfolio-src/` in this repository, and `publish-public.mjs` does not touch either folder. Edit `portfolio-src/` and rebuild (`cd portfolio-src && npm ci && npm run build`; use `npm run build:capture` when the machine or a product picture changes, which needs Playwright with Chromium). Never edit `portfolio/` by hand: the build empties it. Do not put contact details or in-company figures in it; screenshots with operating numbers stay blurred.
- Only repository tooling such as `scripts/check-links.js` and this file may be edited directly.

## Commands

```bash
npm run check-links
```
