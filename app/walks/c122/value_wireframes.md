# Value page and wizard: wireframe options

Wireframes only. Open `value_wireframes.html`: tabs switch option (A, B, C) and screen. It works in light and dark (button top right).

## What today shows (numbers and calculation details)

- Orders counted, scaled to a year ("scaled from N days of data"); date column; filter and the counting SQL.
- Each kind of value (cut cost, grow revenue, avoid risk): amount per order, with a data or estimate tag.
- Share caused by this use case (credit %).
- Market factors: percent per factor, min to max range, bar, amount per year, total effect, running total. Costs and risks are not changed.
- Outside data: sources with licence, Marketplace listings, share/table/period column/value column, country, indicator, series chart, citation, sensitivity (0 to 3).
- Your adjustments: amount adds, percent scales; value before and after them.
- Value a year; value by year (share captured Y1 to Y3); build cost (CAPEX); running cost (OPEX); net per year; payback months with green/amber/red; three-year total.
- Confidence, data share (green at half or more), "how the MVP measures it", the story with source and owner per number.
- The formula bar and footer repeat records × kinds × credit = total on every step.

All of these remain in every option, inside "How we got this number" (table: detail, value, source). Sample figures: 12,400 orders × $27 = $334,800; × 60% = $200,880; + $2,009 market + $5,000 contract = $207,889 a year.

## The steps

Today: about 9 pages (data, filter, kinds, one page per kind, market, brand, outside data x4 pages, adjustments, ramp, cost, story, save). All options: 7 steps: 1 Your data, 2 What it is worth, 3 Market factors, 4 Outside data, 5 Your own items, 6 Timing and costs, 7 Check and save.

## The Outside data (External factors) step

Today it asks "Use public economic data?", then "Pick a source", then Marketplace share, table and two column pickers. Now it is three plain questions, each with a one-line "What this does" and a Skip:

1. Compare with the wider economy? (public data)
2. Use data your company already shares? (Marketplace)
3. How much should it move your number? (A little, Normal, A lot = 0.5, 1.0, 2.0)

Share, table and column pickers move to "Details for your data team", all set to "Pick for me". Default is Skip, so a business user can pass through without choosing.

## Word counts per screen

Today = static visible strings found in the source files (floor: dynamic labels from the server are not counted). Option = words shown by default / words including the "How we got this number" drawer.

| Screen | Today | A | B | C |
|---|---|---|---|---|
| Value page | 136 | 56 / 379 | 107 / 430 | 37 / 360 |
| 1 Your data | 104 | 58 / 117 | 112 / 159 | 61 / 121 |
| 2 What it is worth | 58 | 78 / 143 | 101 / 166 | 77 / 160 |
| 3 Market factors | 43 | 65 / 104 | 116 / 155 | 58 / 114 |
| 4 Outside data | 129 | 102 / 203 | 152 / 253 | 114 / 229 |
| 5 Your own items | 181 | 55 / 86 | 101 / 132 | 55 / 100 |
| 6 Timing and costs | 75 | 68 / 179 | 105 / 216 | 82 / 211 |
| 7 Check and save | 74 | 52 / 129 | 97 / 174 | 50 / 141 |
| Total | 800 | 534 / 1340 | 891 / 1685 | 534 / 1436 |

Honest reading: A and C cut the default words by about a third overall (800 to 534). B does not: it keeps a checklist on every screen, so it is longer than today (891). Today's counts are a floor, so a few single steps (2 and 3) look longer in A and C than today. The real cut there is the number of pages and the detail moved behind one link, not words alone. Total words including the drawer are higher in every option because every calculation detail stays reachable.

Note: option B shows the whole checklist on each screen, so its per-screen count includes the other rows' one-line summaries.

## Which calculation details sit where

| Detail | Today | A | B | C |
|---|---|---|---|---|
| Orders counted, date column, filter | Data pages | Step 1; date and counting query under details | Row 1; same drawer | Step 1; drawer |
| Per-order amounts and credit % | One page per kind | Step 2 fields | Row 2 fields | Typical/Large presets; exact under "Type exact numbers" |
| Market factor percent and range | Factor cards with sliders | Step 3 tick boxes; range in drawer | Row 3; drawer | Preset; exact percent under "Type exact numbers" |
| Source, licence, series, sensitivity, Marketplace table and columns | Four outside-data pages | Step 4 three questions; picks under "Details for your data team" | Row 4 same | Step 4 presets; same details |
| Adjustments | Long form | Step 5 list plus Add | Row 5 | Step 5 |
| Ramp, build, running cost, net, payback | Economics pages | Step 6 fields; results in drawer | Row 6 | Presets; exact in "Type exact numbers" |
| Trust (data share), story, owners | Story and save pages | Step 7 tile; list in drawer | Row 7 | Step 7 |
| Formula bar | Every step | One "Your number so far" bar; full formula in drawer | Sticky result box | Result box |

## Recommendation

A. It asks one thing at a time, so a business user always knows what to do next. B suits people who return often to change one number. C is fastest for a first estimate but hides figures behind presets.

Rows: REQ-1542 (wireframes), REQ-1540, REQ-1541, REQ-1554.
