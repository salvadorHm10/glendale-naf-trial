# Glendale NAF — Blueprint Trial

A trial build of the Police Glendale NAF platform that implements the maximum possible coverage of the Enterprise Blueprint v2 (`reference/GLENDALE_NAF_Enterprise_Blueprint_v2.md`) on a static GitHub Pages + Firestore (staging) stack.

- `index.html` — the QA-passed V2 staging platform build, unmodified core.
- `COVERAGE.md` — every blueprint module mapped: Implemented / Adapted / Reference-only, with the reason.
- `docs/firestore-rules-additions.md` — trial-only rules: optimistic `version` lock + archive immutability.
- `docs/ROLLBACK-RUNBOOK.md` — how to revert a release or restore data safely.
- `.github/workflows/ci.yml` — secret scan + sanity checks on every push.

This is a TRIAL. The official live site remains on Netlify and is never touched by this repo. Trial data lives in the separate staging Firebase project.

Release flow (adapted from blueprint §5):
```bash
git add .
git status --short
git commit -m "feat(v2.0.0): blueprint trial release"
git tag -a v2.0.0 -m "GLENDALE NAF v2.0.0"
git push -u origin main
git push origin v2.0.0
```
