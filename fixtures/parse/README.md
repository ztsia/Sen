# Parse fixtures

`golden.json` is the template engine's shared test file (B09). Both engines, TypeScript in `packages/core` and Kotlin in `apps/shell/core`, must reproduce every expectation in it exactly. Nothing ships from it.

Its expectations are hand-written from `docs/plans/B09-template-engine.md` and the anonymised samples in `docs/notifications.md`. Only the masked texts come from the real Kotlin `OtpMask`, and the uuid4 ids are made up.

`oracle.py` is not an engine. It fills or checks only what is derived: each template's `skeleton`, `skeletonHash` and `id`, each booking's `templateId`, and each transaction id. It also checks the `normalise` pairs.

- Check: `python3 fixtures/parse/oracle.py` (exit 1 on any mismatch)
- Fill: `python3 fixtures/parse/oracle.py --write`, then check again

`gen_golden.py` writes `golden.json` from the hand-written expectations; it reads `masks.json`, the real `OtpMask` outputs for the masked events (the dump of the Kotlin run). Regenerating changes the random event and account ids, so run the oracle `--write` afterwards.
