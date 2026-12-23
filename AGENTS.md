# AGENTS.md

This file is the shared contract for Codex, Claude Code, and other coding agents working in this repository.

## Output-only Repository

This repository is the published GitHub Pages output of the private `resume-source` repository (see `AUTOGEN_NOTICE.md`). `resume-source/scripts/publish-public.mjs` replaces `wiki/` and rewrites `AUTOGEN_NOTICE.md` on every publish.

- Do not edit generated content here (`wiki/`, `AUTOGEN_NOTICE.md`). Make the change in `resume-source` and publish again.
- The old `resume/`, `career/`, `projects/`, `job-templates/`, `wiki-preview/` folders were removed on 2026-12-10 at the owner's request. Do not restore them. `README.md` is a short pointer to `/wiki/`.
- `portfolio/` is the exception: a self-contained static page (`/portfolio/`) that is edited here directly. `publish-public.mjs` does not touch it. Do not put contact details or in-company figures in it; screenshots with operating numbers stay blurred.
- Only repository tooling such as `scripts/check-links.js` and this file may be edited directly.

## Commands

```bash
npm run check-links
```
