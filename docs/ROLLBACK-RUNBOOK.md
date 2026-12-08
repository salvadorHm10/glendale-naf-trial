# Rollback Runbook — Glendale NAF Trial (GitHub Pages)

## Revert the site to the previous release
```bash
git log --oneline -5            # find the last good commit
git revert --no-commit <bad_commit>
git commit -m "revert: roll back faulty trial release"
git push origin main            # GitHub Pages redeploys from main automatically
```

## Re-tag a release
```bash
git tag -a v2.0.0 -m "GLENDALE NAF v2.0.0"   # first release only
git push origin v2.0.0
```

## Restore data (trial staging Firestore)
Data restores are additive merges, never wholesale overwrites, unless the owner explicitly orders a named backup to be rewritten:
1. Read the target backup from the `backups` collection.
2. Merge into live state: fill only what is missing; never overwrite a non-empty newer value; union the tombstone list; merge audit trails by entry id.
3. Verify after writing: per-division officer counts, supervisor count, training/meeting marks, evaluation completeness, week number, tombstones.

## Hard rules
- Never push the production platform file to this trial repo.
- Never commit role codes, passwords, or `.env` files (CI secret scan will fail the run).
- The live Netlify site is never touched by anything in this repo.
