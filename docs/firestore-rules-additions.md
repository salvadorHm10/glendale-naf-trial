# Trial Rules Additions — Optimistic Version Lock + Archive Immutability

These clauses extend the production Firestore rules for the TRIAL only. They implement the blueprint's `OPTIMISTIC_LOCKING_VERSIONING` (§1A / §3) and `VERSIONED_SNAPSHOT_ARCHIVES` (§1D) against the real V2 collections.

## Version lock on state documents
Every document in `officers`, `supervisors`, and `teams` carries an integer `version`. An update is allowed only when the incoming version is exactly the stored version + 1 — a stale client writing with an old version is rejected by the server, the Firestore equivalent of the SQL `CHECK (version >= 1)` + trigger flow:

```
function versionOk() {
  return !('version' in resource.data)
      || request.resource.data.version == resource.data.version + 1;
}
// inside each collection's match block:
//   allow update: if <existing role checks> && versionOk();
```

Migration note: documents created before this clause lack `version`; the first update stamps `version: 1` (allowed by the `!('version' in resource.data)` branch), after which the lock is enforced.

## Archive immutability
```
match /archive/{weekId} {
  allow read: if signedIn();
  allow create: if isCol1();
  allow update, delete: if false;
  match /{document=**} {
    allow read: if signedIn();
    allow create: if isCol1();
    allow update, delete: if false;
  }
}
```
A closed week can never be edited or deleted by any role. Corrections are compensating documents, never snapshot edits (addendum §8.1).

## Audit append-only (already in production rules, restated for the trial)
```
match /audit/{id}        { allow create: if signedIn(); allow update, delete: if false; }
match /officerAudit/{id} { allow create: if signedIn(); allow update, delete: if false; }
```
