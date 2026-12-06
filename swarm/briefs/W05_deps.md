# W05 brief: fix high dependency advisories without breaking changes (REQ-806 item 6, SE-6)
Base SHA: 033c7ff7f (branch origin/scratch/w02-security; it adds app/scripts/audit-gate.mjs). Branch: scratch/w05-deps.
Today audit-gate fails: app/frontend high brace-expansion, dompurify, image-size (via pptxgenjs) + 7 moderate; app/agent/agent/app_shell/web high dompurify + 1 moderate; app/ clean.
Do: in app/frontend and app/agent/agent/app_shell/web run `npm audit fix` (NO --force; no major version bumps; no new packages). Commit only package.json/package-lock.json changes. For anything left that needs a major bump or --force, do NOT apply it: list package, current, fixed version, breaking-change notes.
Verify locally: `node app/scripts/audit-gate.mjs` (report raw), `npm run -s build` in app/frontend, and in app_shell/web its build; then run at most 3 frontend test files that exercise the bumped packages (e.g. pptx export test, a dompurify/cleanHtml test: rg -l 'pptxgenjs|dompurify|cleanHtml' app/frontend/test app/agent/agent/app_shell/web/test). The coordinator runs full suites on serverless.
Commit `chore: SE-6 npm audit fix (no major bumps)`, push, report.
