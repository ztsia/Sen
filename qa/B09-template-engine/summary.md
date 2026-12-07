# qa run — B09-template-engine: findings (exit 1)
head 4f1242cdfa51 · base 2e8ac01cedce (fresh) · maps c3aa466c07fb
project not proven ready: stale: map, suites changed since 2026-11-25
sandbox: base up 4 s · head reused 0 s · MAP ERROR 0
steps: base.up ok 4 s · base.capture ok 103 s · base.down ok 3 s · head.up ok 0 s · head.capture ok 101 s · head.tests ok 3 s · head.down ok 3 s · run.compare ok 1 s
affected: 6 of 81 screens (0 without known sources)
checks ran (desktop): contrast, target, clipped, overlap, covered, focus on every screen (6) · not run: keyboard
checks ran (phone): contrast, target, clipped, overlap, covered, keyboard, focus on every screen (6)
## Failures (0)
## Screens — 10 unchanged · 2 changed · 0 new · 0 removed · 0 MAP ERROR · 0 failed
- [scr:desktop/insights__screen] changed · tree +90 −90 (40 unexplained)
- [scr:phone/insights__screen] changed · tree +90 −90 (40 unexplained)
## Expectations — met 3 · NOT MET 0 · other 0 · UNEXPECTED 2
- [exp:amount-integer-sen] met — amount-integer-sen: ch:2 · unit "never returns anything but an integer": 1 of 1 matched passed (260 ran, jest json)
    $ pnpm exec vitest run packages/core apps/worker -t 'never returns anything but an integer' --reporter=json --outputFile=/home/user/Sen/qa/B09-template-engine/logs/test-amount-integer-sen.head.report /home/user/.qa-Sen-qa-4f1242cdfa/packages/core/src/templates/property.test.ts · exit 0 · 1 s · head 4f1242cdfa51
    tests: 1 matched of 260 · 1 passed · 0 failed · 0 skipped (jest json)
    | JSON report written to /home/user/Sen/qa/B09-template-engine/logs/test-amount-integer-sen.head.report
- [exp:literal-change-stops-match] met — literal-change-stops-match: ch:2 · unit "stops matching when one character of a literal run changes": 14 of 14 matched passed (260 ran, jest json)
    $ pnpm exec vitest run packages/core apps/worker -t 'stops matching when one character of a literal run changes' --reporter=json --outputFile=/home/user/Sen/qa/B09-template-engine/logs/test-literal-change-stops-match.head.report /home/user/.qa-Sen-qa-4f1242cdfa/packages/core/src/templates/property.test.ts · exit 0 · 1 s · head 4f1242cdfa51
    tests: 14 matched of 260 · 14 passed · 0 failed · 0 skipped (jest json)
    | JSON report written to /home/user/Sen/qa/B09-template-engine/logs/test-literal-change-stops-match.head.report
- [exp:golden-events-ts] met — golden-events-ts: ch:6 · unit "events (golden)": 52 of 52 matched passed (260 ran, jest json)
    $ pnpm exec vitest run packages/core apps/worker -t 'events \(golden\)' --reporter=json --outputFile=/home/user/Sen/qa/B09-template-engine/logs/test-golden-events-ts.head.report /home/user/.qa-Sen-qa-4f1242cdfa/packages/core/src/templates/engine.test.ts · exit 0 · 1 s · head 4f1242cdfa51
    tests: 52 matched of 260 · 52 passed · 0 failed · 0 skipped (jest json)
    | JSON report written to /home/user/Sen/qa/B09-template-engine/logs/test-golden-events-ts.head.report
- [unx:desktop/insights__screen/1] UNEXPECTED tree: +       - button "Wed 30 Sep, RM0.00": "30" (+39 more)
- [unx:phone/insights__screen/1] UNEXPECTED tree: +       - button "Wed 30 Sep, RM0.00": "30" (+39 more)
## Tour — 4 opened · 0 clipped · 0 covered · 0 stuck · 0/298 hovers answer
## Checks — 34 new · 248 standing · 34 fixed · console 0 new
- [chk:desktop/insights__screen/1] contrast: div "Wed 30 Sep, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/2] contrast: div "Thu 1 Oct, RM15.80" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/3] contrast: div "Fri 2 Oct, RM11.20" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/4] contrast: div "Mon 5 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/5] contrast: div "Tue 6 Oct, RM15.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/6] contrast: div "Wed 7 Oct, RM59.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1
- [chk:desktop/insights__screen/7] contrast: div "Thu 8 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/8] contrast: div "Fri 9 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/9] contrast: div "Sat 10 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/10] contrast: div "Sun 11 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/11] contrast: div "Mon 12 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/12] contrast: div "Tue 13 Oct, RM14.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/13] contrast: div "Wed 14 Oct, RM15.70" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/14] contrast: div "Thu 15 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/15] contrast: div "Fri 16 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/16] contrast: div "Sat 17 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:desktop/insights__screen/17] contrast: div "Sun 18 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/1] contrast: div "Wed 30 Sep, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/2] contrast: div "Thu 1 Oct, RM15.80" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/3] contrast: div "Fri 2 Oct, RM11.20" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/4] contrast: div "Mon 5 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/5] contrast: div "Tue 6 Oct, RM15.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/6] contrast: div "Wed 7 Oct, RM59.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1
- [chk:phone/insights__screen/7] contrast: div "Thu 8 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/8] contrast: div "Fri 9 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/9] contrast: div "Sat 10 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/10] contrast: div "Sun 11 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/11] contrast: div "Mon 12 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/12] contrast: div "Tue 13 Oct, RM14.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/13] contrast: div "Wed 14 Oct, RM15.70" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/14] contrast: div "Thu 15 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/15] contrast: div "Fri 16 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/16] contrast: div "Sat 17 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
- [chk:phone/insights__screen/17] contrast: div "Sun 18 Oct, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1
## Routes — not run
## Mutants — 0/0 killed · 0 survived · 0 stale · 0 not judged (named)
## Metrics — 12 captures, 8 s each · 0 flag(s) · 16 standing
## Lived-in — not run
## Standing — 248 (248 checks · 0 tour · 0 console) → qa/standing.md (+108 new)
