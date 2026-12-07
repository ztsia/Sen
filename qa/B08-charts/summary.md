# qa run — B08-charts: findings (exit 1)
head 45ce21278723 · base d32d5c872f13 (fresh) · maps 1c7bbd357b70
project not proven ready: stale: map, suites changed since 2026-11-25
sandbox: base up 5 s · head reused 0 s · MAP ERROR 0
steps: base.up ok 5 s · base.capture ok 184 s · base.down ok 3 s · head.up ok 0 s · head.capture ok 125 s · head.down ok 3 s · run.compare ok 2 s
affected: 9 of 81 screens (0 without known sources)
checks ran (desktop): contrast, target, clipped, overlap, covered, focus on every screen (9) · not run: keyboard
checks ran (phone): contrast, target, clipped, overlap, covered, keyboard, focus on every screen (9)
warning: uncommitted changes are not in the run: it captures commits
## Failures (2)
- [fail:base/desktop/dev-gallery-chart-kinds] new on head (base could not reach it), no before picture — {"waitFor":"role=region[name=\"Chart kinds\"]"}: locator.waitFor: Timeout 20000ms exceeded.
    Call log:
    [2m  - waiting for locator('role=region[name="Chart kinds"]').visible().first() to be visible[22m
- [fail:base/phone/dev-gallery-chart-kinds] new on head (base could not reach it), no before picture — {"waitFor":"role=region[name=\"Chart kinds\"]"}: locator.waitFor: Timeout 20000ms exceeded.
    Call log:
    [2m  - waiting for locator('role=region[name="Chart kinds"]').visible().first() to be visible[22m
## Screens — 14 unchanged · 2 changed · 2 new · 0 removed · 0 MAP ERROR · 0 failed
- [scr:desktop/dev-gallery-chart-kinds__chart-kinds] new on head (base could not reach it) → eyes
- [scr:desktop/dev-gallery-charts__charts] changed · tree +1332 −16 (36 unexplained) · pixels 3.0% (tile 0.159) → eyes
- [scr:phone/dev-gallery-chart-kinds__chart-kinds] new on head (base could not reach it) → eyes
- [scr:phone/dev-gallery-charts__charts] changed · tree +1333 −17 (37 unexplained) · pixels 8.5% (tile 0.305) → eyes
- [unm:1] unmapped: apps/web/src/main.tsx — no map entry walks it
## Expectations — met 1 · NOT MET 0 · other 0 · UNEXPECTED 2
- [exp:palette-result-reported] met — palette-result-reported: ch:4 · doc docs/ui/patterns.md: 3 of 3 text(s) found at head 45ce21278723 · base: 2 of 3 already there
- [unx:desktop/dev-gallery-charts__charts/1] UNEXPECTED tree: +   - region "Chart kinds": (+35 more)
- [unx:phone/dev-gallery-charts__charts/1] UNEXPECTED tree: +     - paragraph: Updated 2 min ago (+36 more)
## Tour — 4 opened · 0 clipped · 0 covered · 0 stuck · 0/318 hovers answer
## Checks — 269 new · 0 standing · 0 fixed · console 0 new
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/1] contrast: div "Day 2, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/2] contrast: div "Day 3, RM12.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/3] contrast: div "Day 5, RM23.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/4] contrast: div "Day 6, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/5] contrast: div "Day 7, RM15.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/6] contrast: div "Day 10, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/7] contrast: div "Day 11, RM27.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/8] contrast: div "Day 1, RM52.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/9] contrast: div "Day 3, RM8.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/10] contrast: div "Day 4, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/11] contrast: div "Day 5, RM12.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/12] contrast: div "Day 7, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/13] contrast: div "Day 8, RM6.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/14] contrast: div "Day 9, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/15] contrast: div "Day 10, RM3.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/16] contrast: div "Day 12, RM22.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/17] contrast: div "Day 13, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/18] contrast: div "Day 14, RM7.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/19] contrast: div "Day 15, RM31.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/20] contrast: div "Day 16, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/21] contrast: div "Day 17, RM9.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/22] contrast: div "Day 19, RM28.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/23] contrast: div "Day 20, RM15.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/24] contrast: div "Day 1, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/25] contrast: div "Day 3, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/26] contrast: div "Day 4, RM12.50" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/27] contrast: div "Day 5, RM28.90" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/28] contrast: div "Day 7, RM9.80" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/29] contrast: div "Day 8, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/30] contrast: div "Day 9, RM31.50" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/31] contrast: div "Day 10, RM17.30" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/32] contrast: div "Day 11, RM5.20" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/33] contrast: div "Day 13, RM22.40" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/34] contrast: div "Day 14, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/35] contrast: div "Day 15, RM14.50" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/36] contrast: div "Day 17, RM6.10" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/37] contrast: div "Day 19, RM11.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/38] target: rect "Income, RM5,850.00" 10×144 under 24 px — shared chrome chrome:3
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/39] target: rect "Fixed costs, RM2,500.00" 10×62 under 24 px — shared chrome chrome:4
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/40] target: rect "Spending, RM3,000.00" 10×74 under 24 px — shared chrome chrome:5
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/41] target: rect "Savings, RM350.00" 10×9 under 24 px — shared chrome chrome:6
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/42] target: rect "Rent, RM1,850.00" 10×46 under 24 px — shared chrome chrome:7
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/43] target: rect "Bills, RM650.00" 10×16 under 24 px — shared chrome chrome:8
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/44] target: rect "Food, RM2,420.00" 10×60 under 24 px — shared chrome chrome:9
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/45] target: rect "Transport, RM580.00" 10×14 under 24 px — shared chrome chrome:10
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/46] target: rect "Salary, RM5,850.00" 10×163 under 24 px — shared chrome chrome:11
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/47] target: rect "Side gig, RM600.00" 10×17 under 24 px — shared chrome chrome:12
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/48] target: rect "Spent, RM3,372.50" 10×94 under 24 px — shared chrome chrome:13
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/49] target: rect "Saved, RM3,077.50" 10×86 under 24 px — shared chrome chrome:14
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/50] target: path "Groce…, −RM624.50" 24×12 under 24 px — shared chrome chrome:15
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/51] target: path "Trans…, −RM287.00" 24×6 under 24 px — shared chrome chrome:16
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/52] target: path "Eatin…, −RM412.00" 24×8 under 24 px — shared chrome chrome:17
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/53] target: path "Refund, RM125.00" 24×2 under 24 px — shared chrome chrome:18
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/54] target: path "Other, −RM199.00" 24×4 under 24 px — shared chrome chrome:19
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/55] target: path "Start, RM150.00" 39×19 under 24 px — shared chrome chrome:20
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/56] target: path "Left, RM145.00" 39×19 under 24 px — shared chrome chrome:21
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/57] covered: button "Emergency fundRM1,200.00" 192×32 under button.tap "CarRM800.00" — shared chrome chrome:22
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/58] covered: button "Fixed costsRM1,800.00" 165×32 under button.tap "LeftRM1,247.50" — shared chrome chrome:23
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/59] covered: button "Fixed costsRM1,520.00" 165×32 under button.tap "LeftRM1,284.50" — shared chrome chrome:24
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/60] covered: button "Eating outRM842.50" 142×32 under button.tap "TransportRM306.00" — shared chrome chrome:25
- [chk:desktop/dev-gallery-chart-kinds__chart-kinds/61] covered: button "GroceriesRM412.00" 141×32 under button.tap "OtherRM123.00" — shared chrome chrome:26
- [chk:desktop/dev-gallery-charts__charts/1] contrast: div "Day 2, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/2] contrast: div "Day 3, RM12.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/3] contrast: div "Day 5, RM23.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/4] contrast: div "Day 6, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/5] contrast: div "Day 7, RM15.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/6] contrast: div "Day 10, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/7] contrast: div "Day 11, RM27.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/8] contrast: div "Day 1, RM52.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/9] contrast: div "Day 3, RM8.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/10] contrast: div "Day 4, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/11] contrast: div "Day 5, RM12.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/12] contrast: div "Day 7, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/13] contrast: div "Day 8, RM6.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/14] contrast: div "Day 9, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/15] contrast: div "Day 10, RM3.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/16] contrast: div "Day 12, RM22.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/17] contrast: div "Day 13, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/18] contrast: div "Day 14, RM7.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/19] contrast: div "Day 15, RM31.00" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/20] contrast: div "Day 16, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/21] contrast: div "Day 17, RM9.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/22] contrast: div "Day 19, RM28.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/23] contrast: div "Day 20, RM15.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:1
- [chk:desktop/dev-gallery-charts__charts/24] contrast: div "Day 1, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/25] contrast: div "Day 3, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/26] contrast: div "Day 4, RM12.50" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/27] contrast: div "Day 5, RM28.90" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/28] contrast: div "Day 7, RM9.80" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/29] contrast: div "Day 8, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/30] contrast: div "Day 9, RM31.50" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/31] contrast: div "Day 10, RM17.30" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/32] contrast: div "Day 11, RM5.20" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/33] contrast: div "Day 13, RM22.40" 36×36 contrast 2.2:1 (#4b5b6c on #7096c6), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/34] contrast: div "Day 14, RM0.00" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/35] contrast: div "Day 15, RM14.50" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/36] contrast: div "Day 17, RM6.10" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/37] contrast: div "Day 19, RM11.90" 36×36 contrast 3.3:1 (#4b5b6c on #90b7e8), needs 4.5:1 — shared chrome chrome:2
- [chk:desktop/dev-gallery-charts__charts/38] target: rect "Income, RM5,850.00" 10×144 under 24 px — shared chrome chrome:3
- [chk:desktop/dev-gallery-charts__charts/39] target: rect "Fixed costs, RM2,500.00" 10×62 under 24 px — shared chrome chrome:4
- [chk:desktop/dev-gallery-charts__charts/40] target: rect "Spending, RM3,000.00" 10×74 under 24 px — shared chrome chrome:5
- [chk:desktop/dev-gallery-charts__charts/41] target: rect "Savings, RM350.00" 10×9 under 24 px — shared chrome chrome:6
- [chk:desktop/dev-gallery-charts__charts/42] target: rect "Rent, RM1,850.00" 10×46 under 24 px — shared chrome chrome:7
- [chk:desktop/dev-gallery-charts__charts/43] target: rect "Bills, RM650.00" 10×16 under 24 px — shared chrome chrome:8
- [chk:desktop/dev-gallery-charts__charts/44] target: rect "Food, RM2,420.00" 10×60 under 24 px — shared chrome chrome:9
- [chk:desktop/dev-gallery-charts__charts/45] target: rect "Transport, RM580.00" 10×14 under 24 px — shared chrome chrome:10
- [chk:desktop/dev-gallery-charts__charts/46] target: rect "Salary, RM5,850.00" 10×163 under 24 px — shared chrome chrome:11
- [chk:desktop/dev-gallery-charts__charts/47] target: rect "Side gig, RM600.00" 10×17 under 24 px — shared chrome chrome:12
- [chk:desktop/dev-gallery-charts__charts/48] target: rect "Spent, RM3,372.50" 10×94 under 24 px — shared chrome chrome:13
- [chk:desktop/dev-gallery-charts__charts/49] target: rect "Saved, RM3,077.50" 10×86 under 24 px — shared chrome chrome:14
- [chk:desktop/dev-gallery-charts__charts/50] target: path "Groce…, −RM624.50" 24×12 under 24 px — shared chrome chrome:15
- [chk:desktop/dev-gallery-charts__charts/51] target: path "Trans…, −RM287.00" 24×6 under 24 px — shared chrome chrome:16
- [chk:desktop/dev-gallery-charts__charts/52] target: path "Eatin…, −RM412.00" 24×8 under 24 px — shared chrome chrome:17
- [chk:desktop/dev-gallery-charts__charts/53] target: path "Refund, RM125.00" 24×2 under 24 px — shared chrome chrome:18
- [more:checks] 155 more in results.json
## Routes — not run
## Mutants — 0/0 killed · 0 survived · 0 stale · 0 not judged (named)
## Metrics — 18 captures, 7 s each · 6 flag(s) · 16 standing
- [more:metrics] 6 more in results.json
## Lived-in — not run
## Standing — 0 (0 checks · 0 tour · 0 console) → qa/standing.md (+0 new)
- [more:standing] 36 more in results.json
