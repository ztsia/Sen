# Charter — B08-charts
security: yes — apps/web/src/blocks/chart/roles.ts (auth, role or session code)
stubs: none

- [ch:1] every kind draws from a description alone in the gallery, with its table behind it — axis: regression — rung 2: the dev gallery is the fixture screen — by: screen dev-gallery-chart-kinds/chart-kinds
- [ch:2] no chart outside the component draws its own geometry except SpendCalendar — axis: regression — rung 7: no screen shows where geometry is drawn — by: manual — ask: Is any chart in blocks/charts.tsx or goals.tsx still drawing its own svg geometry, other than SpendCalendar?
- [ch:3] Home and Insights read as before in all twelve look-and-mode pairs, trees and e2e green — axis: regression — rung 1: the real screens captured against base — by: screen home/screen
- [ch:4] six series colours pass the checks, or the report says which pass and the owner decides — axis: copy — rung 6: patterns.md must state the result — by: expectation palette-result-reported
- [ch:5] pixel changes only in chart areas, no metric flag except installBytes, first-screen code not grown — axis: regression — rung 1: the tour and metrics of the captured screens — by: screen insights/screen
- [ch:6] Home and Insights no slower than main beyond the limits — axis: regression — rung 7: frame times need a device-like run — by: manual — ask: Does node apps/web/scripts/frame-times.mjs show Home and Insights within the limits against main?
- [ch:7] QA's full run says ship, with the eyes pass on every changed screen — axis: regression — rung 1: eyes on the captured screens — by: eyes
- [ch:8] a tap holds a point, a second opens, the legend never hides the last series — axis: state — rung 7: no listed suite runs interact.test.ts and no screen walks a tap — by: manual — ask: On a chart, does a first tap hold its amount, a second open the payments, and can the legend never hide the last series? — advisory
- [ch:9] the gallery's calendar chart page also loads and shows its heading — axis: layout — rung 1: second gallery screen at phone width — by: screen dev-gallery-charts/charts — advisory
