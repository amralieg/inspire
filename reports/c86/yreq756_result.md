# yreq756: REQ-756 answer-due comparison (App-side fast classifier vs stuffing more tables into one model context)

REQ-756 NOT-WALKABLE scratch/c98_yreq756 9f6cf27e6 (answer-due comparison measured on origin/dev 01670758d): no product code changed; the row is an ANSWER-DUE comparison for Amr, not a walkable UI check (NOT-WALKABLE). Earlier briefs wkA3r2 and wkA3r3 ended BLOCKED on exactly that and measured nothing; this run measured it.

## Method (one bench dataset: bench6 tpcds_sf1, 24 tables, 426 columns, 25 gold use cases in the bench6 answer key)
- Same serverless gateway (my-uae), same generator model (Sonnet 5.5) and same judge (Sonnet 5.5) in both arms. One run each, default sampling, so recall differences of 1-2 use cases are noise.
- Arm A, App-side classifier then use cases: the App's real `tablePrompt` (app/backend/lib/appTableLabels.js) on Haiku 5.5, all 24 tables in one batch; keep transactional and master tables; Sonnet proposes 20 use cases from the kept tables only.
- Arm B, stuff everything: Sonnet gets all 24 tables with their columns in one context and proposes 20 use cases.
- Recall = gold use cases covered by at least one proposed use case, judged by the same Sonnet prompt for both arms.

## Results (measured)
| | A: classifier then Sonnet | B: all tables in one context |
|---|---|---|
| Tables seen by the big model | 17 of 24 (7 dropped as reference/technical) | 24 of 24 |
| Wall time to the full use-case list | 2.9 s classify + 19.0 s = 21.9 s | 21.3 s |
| Tokens: small model (Haiku) | 5,911 (5,401 in / 510 out) | 0 |
| Tokens: big model (Sonnet) | 7,644 (4,478 in / 3,166 out) | 8,698 (5,169 in / 3,529 out) |
| Use-case recall vs gold | 19 / 25 | 19 / 25 |
Time to FIRST use case was not isolated (calls were not streamed); the list times above are an upper bound for both arms.

## Extrapolation (arithmetic on the measured numbers, NOT measured)
- Prompt cost per table is about 215 tokens (5,169 / 24, columns included). The brief's example, 20 catalogs x 10 databases x 50 tables = 10,000 tables, is about 2.2 M tokens: it does not fit one context (1 M or less) and would be about 400x the measured prompt, with lost-in-the-middle risk. Stuffing stops being an option at roughly 4,000 to 5,000 tables, long before that.
- The classifier costs about 225 Haiku input tokens per table, batches in parallel and scales linearly, so 10,000 tables is about 2.3 M small-model input tokens; the big model then only sees the kept subset.

## Conclusion
- At 24 tables stuffing is as good and simpler: equal recall (19/25 each), same wall time, 36% fewer total tokens (8.7 k vs 13.5 k; the classifier trims Sonnet tokens by 12% but adds 5.9 k Haiku tokens) and no extra step. The classifier adds a 2.9 s step and 5.9 k small-model tokens and gives no recall gain here.
- The classifier is required at customer scale, not for quality at small scale: it is what makes "fast discovery over thousands of tables" possible, since one context cannot hold them and the classifier's labels also carry the prod/dev and reference/master/transactional signal that the agent consumes (REQ-582, REQ-583).
- Decision stays as recorded in REQ-582: App-side fast classifier. Stuffing is only a fallback for scopes under about 100 tables, where it costs the same.
- NOT measured: a full agent run end to end, scopes above 24 tables, dollar cost (tokens only; no price table used), and variance across repeated runs.

Created and deleted: nothing in any workspace (no App, job, alert, dashboard or Genie space). Lines added and removed: src 0/0, tests 0/0, reports +46/-0.
DONE 9f6cf27e6
