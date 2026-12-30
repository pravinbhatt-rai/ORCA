# Release status and upgrade/rollback

## Current release state

The package metadata is version `0.1.0` and exposes a local `orca` CLI entry point. This is source/package preparation, not a published or signed release. No platform installer, signed update manifest, desktop bundle, release artifact, or demo recording has been generated. macOS setup preflight and CLI daemon start/status/stop were run in this environment. Linux and Windows are not declared supported until clean-host install/runtime tests pass.

## Build and verify

```sh
npm ci
npm run lint
npm run build
npm test
npm audit
npm run verify
```

`npm run verify` records the Node/npm/OS/architecture, current Git commit, timestamp, checks, test skips, npm audit, local performance baseline and backlog result in `docs/VERIFICATION_REPORT.md`. It returns nonzero while tracked backlog requirements remain open. Capture the generated report with the release candidate; do not edit away failed/open results.

## Upgrade

1. Stop with `node bin/orca.mjs stop`.
2. Create and validate a backup: `node bin/orca.mjs db backup`.
3. Update the source checkout to the intended version/tag.
4. Run the matching setup script (`npm ci`), then `node bin/orca.mjs start`.
5. Check `node bin/orca.mjs status`, `node bin/orca.mjs db check`, and the verification report.

Migrations run at daemon startup. Historical populated-database upgrade/restore matrices are incomplete; keep the backup until the instance has been inspected.

## Rollback

Stop the daemon and restore a verified backup using `node bin/orca.mjs db restore <backup.sqlite>`, then start the prior source version. Restore preserves the replaced DB and SQLite sidecars under a timestamped `.pre-restore-*` name. Database downgrade compatibility is not guaranteed; restore the matching pre-upgrade backup instead of opening a newer schema with older code.

## Changelog

No release changelog exists yet. Phase status and unverified features are tracked in `docs/IMPLEMENTATION_TODO.md`, `docs/KNOWN_LIMITS.md`, and `docs/VERIFICATION_REPORT.md`.
