# Build plan & resume notes: Harbor (Linux & Docker course)

Static site, no build step, no backend. GitHub Pages from `main` (root).
Live: https://pranav-sri-vasthav-tenali-gnana.github.io/learn-docker-linux/
Preview locally: `node tools/serve.mjs 5181` → http://localhost:5181 · Validate: `node tools/check.mjs`

Same engine and lesson schema as the sister projects (C:\Users\tgpra\Documents\learn-rest-api and learn-ai-engineering); see learn-rest-api/BUILD_PLAN.md for the full schema description.
- `js/course.js`: syllabus (46 lessons, 10 modules). `js/lessons/mXX.js`: `export default { '<lessonId>': {...} }`.

## Quality bar (user request)
Lessons must be DETAILED, not compact: about 8-11 steps each, 2-3 substantial paragraphs per step, a callout, "What changed" lists, live metrics with '!'/'+' markers, a rich node diagram with per-step overrides and flows, a recap table, a "Build it" code tab with real commands (bash, Dockerfile, compose.yaml), and 3 quiz questions. Reference lessons: learn-rest-api/js/lessons/m10.js 'idempotency-keys', learn-ai-engineering/js/lessons/m04.js 'rag-pipeline'.
Beware: lesson text is in single-quoted JS strings. Avoid raw apostrophes (use \u2019) and raw single quotes inside code snippets in text (code tabs use backtick template strings; escape backticks and ${ there).

## Status
- [x] m01-m04 Linux lessons (detailed)
- [x] m05-m09 Docker lessons (detailed)
- [x] m10 capstones (detailed)
- [x] js/playground.js: simulated Linux terminal on a fake filesystem (pwd, ls -l, cd, cat, mkdir, touch, chmod, chown, ps, kill, grep) + Docker command simulator (run, ps, images, stop, rm, logs) on fake state
- [x] js/lab.js: Dockerfile Lab: choose base image, instruction order, multi-stage, non-root user, .dockerignore, cache mounts → estimated image size, rebuild time, security score, warnings, generated Dockerfile
- [x] README, live URL checked (2026-11-28: lesson, playground terminal + Docker simulator and Dockerfile Lab load with no console errors)

Commit and push after each module (`git push` uses Git Credential Manager; the `gh` CLI login is expired).
