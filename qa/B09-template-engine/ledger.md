# Ledger — B09-template-engine

The verdict (round 1, head 4f1242c) is NEEDS YOU: five criteria pass, six are manual rows. Each is answered here from
this session's own runs. Runs were on head 4f1242c, plus the two e2e test fixes after it (below).

## The manual rows

| Row | Answer | Evidence |
|---|---|---|
| ch:1 both engines pass every golden fixture | Yes, locally. CI's `shell.yml` runs both on the PR (it now also triggers on `fixtures/**` and `docs/notifications.md`) | `gradle -p apps/shell/core test`: GoldenTest 111 tests, 0 failures; PropertyTest 32 (1 skipped), 0 failures; KnownWordingTest 6, 0 failures. TypeScript: `events (golden)` 52 of 52 (qa's own run) |
| ch:3 the emulator books offline with the server's id | **Yes, in CI**: a cloud session has no KVM (`docs/cloud.md` §5), so CI's `emulator` job ran it on PR #29 at cd68c3a: 35 tests passed (`main`: 31), the four new `KnownWordingTest` among them. The id rule itself is checked on the JVM (KnownWordingTest: txn id = `Ids.txn(event.id, 0)`) and on the server (book.test.ts: *a TNG payment with a template books a spend, with the id the phone derives*) | `gradle assembleE2e assembleE2eAndroidTest`: BUILD SUCCESSFUL |
| ch:4 a re-read is idempotent | Yes | `book.test.ts` › *a re-read is idempotent (Done-when 4)*: passed |
| ch:5 pgTAP covers `parse_templates`; payments and txn show real rows | Yes | `pnpm test:db`: pgTAP 522 ok (`test/templates.sql .. ok`); vitest 237 passed, 16 skipped. `e2e:server`: *Payments lists what the notifications booked, a payment says what its bank said, and Skipped lists what Sen set aside*: passed |
| ch:7 another person's re-read sees none of theirs (advisory) | Yes | `book.test.ts` › *another person's re-read sees no template or event of theirs, and books none of them*: passed |
| ch:8 a capture of payments (advisory) | Its tree compares clean on head (`catalogue.spec.ts -g payments`, 60 passed); the screen's component didn't change, only its data source | — |

## The other runs (one at a time)

- `pnpm e2e`: 1538 passed, 6 failed. All six were tests that B09's decided changes outdated, both fixed after the verdict
  (commit "e2e: the no-target ring holds nothing…"):
  - four `chart-popover` tap tests on *ring: one ring no target*, which draws only its track (D164). They are replaced by
    one test that a tap on it opens nothing.
  - two `production.spec` tests still listed payments, txn and skipped as *Not built yet*.
  The re-run of both files gave 20 passed.
- `e2e:lived`: 24 passed.
- `e2e:server`: 8 passed, 1 failed: *a suspended person is told their access is paused*. **Standing, not B09's:** it fails
  3 of 6 repeats on this branch and 2 of 6 on `main` (2e8ac01). Recorded in the handoff.
- `qa-diff`: 88 entries, 0 check findings. One tree changed: Insights' calendar, whose day cells now start on Monday (D164,
  U0). Its contrast findings (3.3:1 day cells) stand on `main` too (`qa/standing.md`, the gallery's calendar).
- Metrics, two confirmed flags:
  - `POST /api/sync`: 18 queries against 14. Expected: the server now reads and books what arrives (templates, accounts,
    account names, the new events, then the bookings).
  - `step:subscription/1` first change: 280 ms against 144 ms. B09 changed nothing on that journey; unexplained, left for
    the polish pass.
- Security review: no findings. `pnpm typecheck`, `pnpm lint`, `pnpm test` (698 passed): green.
- `pnpm security`: first run failed. The audit found new high advisories, standing on `main` with the same lockfile:
  cross-spawn via eslint, ws via wrangler's miniflare, and tar via the Capacitor CLI. gitleaks wasn't on PATH. Fixed with
  three `pnpm.overrides` (commit "Overrides for cross-spawn, ws and tar"); `cap sync`, lint and the unit tests pass on them.
  gitleaks 8.30.1 was installed from the release, checked against CI's pinned hash. The re-run passed: audit, 492 commits
  with no leaks, and the lint rules.
- `pnpm hygiene`: passed. The `DENYLIST` secret isn't set in a cloud session, so only `private/` was checked.
- Production: a new test, *B09's screens in production show nothing made up, and never break*. On payments, txn and
  skipped it checks that each screen draws its own heading, with no broken page, no *Not built yet*, no `RM` figure and no
  made-up name. `production.spec.ts`: 11 passed.

## Retro

- **Found late:** six e2e tests outdated by decided changes (D164's ring, screens made real). The units that made those
  changes ran their own suites, but not `pnpm e2e` whole. The next brief that changes a chart example or makes a screen
  real names `chart-popover.spec.ts` and `production.spec.ts` in its Done-when.
- **Cost the most:** U8 on Sonnet (the listener, the outbox and sync across six Android files) and U7's long API and e2e
  fixture setup on Haiku.
- **Changed because of it:** the two specs above. No tooling change this slice.
