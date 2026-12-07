# NEEDS YOU — B09-template-engine
head: 4f1242cdfa5179390d43d91fe843986bd461eefb
base: 2e8ac01cedcea3525c9bb5743b42aa1b6eb9348d
maps: c3aa466c07fb
criteria: 5 pass · 0 fail · 6 unverifiable · 0 blocked · 0 waived

## Criteria
- [exp:amount-integer-sen] PASS — amount-integer-sen: ch:2 · unit "never returns anything but an integer": 1 of 1 matched passed (260 ran, jest json)
- [exp:literal-change-stops-match] PASS — literal-change-stops-match: ch:2 · unit "stops matching when one character of a literal run changes": 14 of 14 matched passed (260 ran, jest json)
- [exp:golden-events-ts] PASS — golden-events-ts: ch:6 · unit "events (golden)": 52 of 52 matched passed (260 ran, jest json)
- [ch:2] PASS — amount-integer-sen, literal-change-stops-match: both property tests met
- [ch:6] PASS — golden-events-ts: 52 of 52 golden events passed on the TS engine — advisory
- [ch:1] UNVERIFIABLE — both engines pass every golden fixture with identical results, CI runs both: manual — ask: Is the shell workflow green, with gradle core test and the TS golden suite reading fixtures/parse/golden.json?
- [ch:3] UNVERIFIABLE — on the emulator a fixture template syncs down, a posted notification is booked offline and syncs with the server's id: manual — ask: On the emulator in airplane mode, was a posted fixture notification booked, and did it sync with the same id the server's re-read gives?
- [ch:4] UNVERIFIABLE — a server re-read of old events is idempotent: manual — ask: Does pnpm test:db pass the book.test.ts block 'a re-read is idempotent'?
- [ch:5] UNVERIFIABLE — pgTAP covers parse_templates, and payments and txn show real rows in Playwright against the seeded local database: manual — ask: Do pnpm test:db and payments.server.spec.ts both pass against the local database seeded with fixture templates?
- [ch:7] UNVERIFIABLE — another person's re-read sees none of the templates or events of theirs: manual — ask: Does pnpm test:db pass the book.test.ts case where another person's re-read sees none of theirs? — advisory
- [ch:8] UNVERIFIABLE — payments/screen: summary.md lists no payments screen among the changed or affected ones, so no capture of it is cited — would prove it: a capture of payments/screen on head — advisory

## Expectations
- [unx:desktop/insights__screen/1] finding — insights day cells are new on head; the spec does not explain them
- [unx:phone/insights__screen/1] finding — insights day cells are new on head; the spec does not explain them

## Findings
- Minor [unx:desktop/insights__screen/1] new calendar-day cells on insights (tree +90 −90), not explained by the spec — files: apps/web/src/blocks/chart/roles.ts
- Minor [unx:phone/insights__screen/1] new calendar-day cells on insights (tree +90 −90), not explained by the spec — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/1] contrast: div "Wed 30 Sep, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/2] contrast: div "Thu 1 Oct, RM15.80" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/3] contrast: div "Fri 2 Oct, RM11.20" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/4] contrast: div "Mon 5 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/5] contrast: div "Tue 6 Oct, RM15.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/6] contrast: div "Wed 7 Oct, RM59.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/7] contrast: div "Thu 8 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/8] contrast: div "Fri 9 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/9] contrast: div "Sat 10 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/10] contrast: div "Sun 11 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/11] contrast: div "Mon 12 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/12] contrast: div "Tue 13 Oct, RM14.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/13] contrast: div "Wed 14 Oct, RM15.70" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/14] contrast: div "Thu 15 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/15] contrast: div "Fri 16 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/16] contrast: div "Sat 17 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:desktop/insights__screen/17] contrast: div "Sun 18 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/1] contrast: div "Wed 30 Sep, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/2] contrast: div "Thu 1 Oct, RM15.80" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/3] contrast: div "Fri 2 Oct, RM11.20" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/4] contrast: div "Mon 5 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/5] contrast: div "Tue 6 Oct, RM15.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/6] contrast: div "Wed 7 Oct, RM59.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/7] contrast: div "Thu 8 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/8] contrast: div "Fri 9 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/9] contrast: div "Sat 10 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/10] contrast: div "Sun 11 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/11] contrast: div "Mon 12 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/12] contrast: div "Tue 13 Oct, RM14.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/13] contrast: div "Wed 14 Oct, RM15.70" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/14] contrast: div "Thu 15 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/15] contrast: div "Fri 16 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/16] contrast: div "Sat 17 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts
- Minor [chk:phone/insights__screen/17] contrast: div "Sun 18 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — uncorroborated page check: the element is new on head (not on the base screen) — files: apps/web/src/blocks/chart/roles.ts

## Spec cases
- none (the runner ran data only)

## Gaps
- none

## Standing
- 248 standing item(s), never gating — qa/standing.md

## Notes
- lived-in: not run in this step
- tests: 3 named test(s) run by qa itself on the head sandbox: 3 met · 0 NOT MET · 0 unverifiable; the command, counts and output are under each in summary.md
- page checks: 34 uncorroborated (Minor), 0 cleared by a met test (Note); a page check gates only when eyes rules its screen wrong or its element was on the base screen too, and its screen changed; a met test that clears it makes it a Note
- routes: no route table
- advisory: 3 charter row(s) beyond the spec (ch:6, ch:7, ch:8); checked and reported, never gating
- round 1: full — round 1

cost: plan $0.21 · eyes $0.00 · judge $0.13 · security $0.19 · runner 0 · total $0.53
Report: https://claude.ai/artifact/Fwuc2HEbADHkgnHF82KRpD
