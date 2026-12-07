# Handoff

## Where things stand (7 Dec)

**B09 · The template engine** is built and QA'd on branch `B09/template-engine`; its PR to `main` waits for the owner's
merge. B08 is merged. Next: the two B10s, **Models in admin** (`docs/briefs/B10-models-admin.md`; admin's *Models* design
page is drawn and approved first, D154) and **New wording: drafting and booking** (`docs/briefs/B10-drafting.md`, which makes
the first real templates and takes B09's phone check), both on **Opus** (`/model opus`, D158).

- **What B09 did:** one engine, word for word the same in TypeScript (`packages/core/src/templates/`) and Kotlin
  (`apps/shell/core/.../templates/`), both tested over `fixtures/parse/golden.json` (23 templates, 52 events, hand-written
  expectations, ids from a Python oracle). The contract is `docs/plans/B09-template-engine.md`. `parse_templates` (migrations
  0015–0016, RLS, pgTAP); the server reads and books every arriving event and re-reads a person's events when a template is
  written (`packages/db/src/book.ts`), idempotently; templates join the offline copy; `payments`, `txn` and `skipped` are real.
  The phone reads a known wording before the OTP filter and books it natively offline (outbox v6), with the same ids.
- **QA:** `qa/B09-template-engine/verdict.md` is **NEEDS YOU** at 4f1242c: 5 pass, 6 manual rows, each answered from this
  session's runs in `qa/B09-template-engine/ledger.md`. Security review clean.
  `pnpm e2e` green after two outdated specs were fixed (ledger); `e2e:lived` 24/24; `qa-diff` 0 check findings, two metric
  flags explained in the ledger; `pnpm security` passes (three tooling overrides added for new advisories). Report: https://claude.ai/artifact/Fwuc2HEbADHkgnHF82KRpD
- **Not proven here:** the emulator test (no KVM in a cloud session); CI's `emulator` job in `shell.yml` runs it on the PR.

## Open with the owner (decide when you merge)

1. **Which account is this?** (Review) waits for B10: a booking whose account can't be found is `needs_attention` with no
   account, and Review's question comes with its items.
2. **Beyond the brief:** `parse_templates.direction` (an `internal` template's side) and `balance` in a read's result.
3. **A known wording skips the OTP filter** (D119, D121): an event a template reads is stored with its numbers and reaches
   JavaScript through the bridge (*Captured on this phone*); the server holds the same text, and the dedupe key is still the
   masked text's. The OTP non-negotiable now leans on the templates: a loose provisional template (`{any}`, `{reference}`)
   that matched an OTP-bearing bank message would store its code. Only an `ignore`/`otp` template drops one before the filter.
4. **Skipped's *This was a payment*** shows in previews only until B10 serves `event.restore`.
5. **The preview's seed** reads `fixtures/parse/golden.json` during Vercel's preview deploy: check the first preview seeds.
6. **Grab's GrabCoins line** is a `context` template in the golden file; `notifications.md`'s older notes call holds
   `ignore`, the code uses kind `hold` (spec §6.2, D87).

## Deviations the PR explains

U0 added (D164's follow-ups); U1 and the U5 schema are the main session's (shape), as are the golden file's one-character
fix, `.prettierignore` for the generated JSON, and Skipped's preview-only button. Enum checks live in migration 0016, not the
Drizzle schema. The phone sends a `masked` copy beside an unmasked event instead of a TypeScript port of `OtpMask`, and never
sends its own transaction: the server books it with the same id (`ON CONFLICT DO NOTHING`). Bookings stay `needs_attention`
until B12 (no category). Payments' cycles are derived in `apps/api/src/payments.ts` until B13.

## First, next session

1. `git fetch origin && git ls-remote --heads origin 'B10*'`; continue or create the slice's branch from `origin/main`.
2. Read the B10 brief, `docs/modules.md` (which B10 first), `docs/plans/B09-template-engine.md` (the engine's contract) and D87, D108, D119.
3. Money is integer sen; lint bans `Number()`/`parseInt`/`parseFloat`.

## Don't argue again

The engine's contract (one page, both languages). The server's booking is the one kept. The dedupe key is always the masked
text's. Shape versus fill.

## Facts

- QA runs: `qa verify --spec docs/briefs/<file> --security`; then `node scripts/qa-diff.mjs --out qa-artifacts/<branch>/diff`,
  `pnpm --filter @sen/web e2e:lived`, `pnpm test:db`, `e2e:server`, `pnpm e2e`, one at a time (ports, CPU).
- `gradle assembleDebugAndroidTest` fails on duplicate kotlin-stdlib in the cordova plugins module; CI builds
  `assembleE2eAndroidTest`, which passes.
- **Standing flaky test:** `e2e:server`'s *a suspended person is told their access is paused* fails about a third to a half
  of runs, on `main` too; cause not investigated. Not B09's; worth a look in the polish pass.
- A stale preview server from a killed e2e run holds 4173/4174: kill it before the next run.
