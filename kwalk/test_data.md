# rc.7 walk test data (my-uae)

Read-only checks run 2026-11-10 on warehouse 0ece1cdc84e98661 (SELECT only). Nothing was created.

## Sources per walk group

| Group | Use case | Source | Verified | Used by REQ |
|---|---|---|---|---|
| G1 forecast (MVP-A) | Hourly pickups by zone | `samples.nyctaxi.trips` | 21,932 rows, pickups 2016-01-01 to 2016-02-29 | 043, 048, 072 |
| G2 entity matching (MVP-B) | Duplicate passenger profiles | `inspire_kinds.airline_e2e_rc4.pax_profile` | 5,000 rows, 4,991 distinct name+DOB (9 duplicate identities) | 005, 008, 050, 051, 052, 056, 057, 058, 062, 072 |
| G3 money and scope (MVP-C) | Spend by currency | `amrali_semunity.inspire_t1_retail_bank.transactions` | 2.78M AED rows; USD 161,959; INR 32,276; EUR 1,191; PHP, PKR, EGP, GBP, CNY, SAR also present; `amount_aed` column | 024, 025, 067, 072 |
| G3 scoped retail (MVP-C) | Brand scope for REQ-021/022 | `inspire_kinds.walk_rc7.walk_multibrand_sales` (created 2026-11-10) | 3,333 rows, 6 currencies, Golden Crumbs = 76 rows | 021, 022 |
| G4 wizard and Discover (MVP-D) | Bakehouse sales | `samples.bakehouse.sales_transactions`, `sales_franchises`, `sales_customers` | 3,333 transactions; 300 customers, all unique | 001–004, 009, 010, 019, 020, 023, 026, 027, 060, 063, 075–078 |
| G7 access | Schema the App SP cannot read | `inspire_kinds.walk_rc7_access.walk_denied` (created 2026-11-10, no grants) | 48 rows | 037, 038, 039, 040, 041, 042 |

## Why these sources

- **REQ-021/022 multi-brand table.** No table on my-uae has both a brand column and a real multi-currency amount. The bank table has currency and `amount_aed` but no brand. The bakehouse franchises give a real brand (franchise name) and a real country. The CTAS in `create_walk_sources.sql` joins them and derives currency from the country.
- **No Starbucks rows.** The bakehouse franchises and the bank table's merchant_name have no Starbucks (0 rows). Other my-uae tables were not searched. Golden Crumbs (US, 76 transactions) stands in for the scope value. Amr: say if you want a different scope value.
- **Entity matching.** The bakehouse customers have no duplicates (300 of 300 unique by ID, email and name). `pax_profile` is the only source with duplicate identities, and it is the table rc.4 used for N06.
- **Currency caveat.** The CTAS does not convert amounts. Use `walk_multibrand_sales` for the currency split and the brand scope. Do not quote its money values. The bank table is the money source because it carries `amount_aed`.

## Resolved (coordinator, 2026-11-10)

- Walk data is in `inspire_kinds.walk_rc7` (not Semunity). Access test table is in `inspire_kinds.walk_rc7_access`. Both have no grants. Objects are listed in `created_objects.md`.
- Walk time: three runners in parallel. See `walk_plan.md`, "Time estimate".

## REQ-060b: per-user access on Fast pages (Lakebase)

**Decided (coordinator, 2026-11-11):** option (b). Lane P builds per-user access on Fast pages, enforced by the database or App views. The row walks the per-user App on Lakebase once rc.7 carries lane P's work. MVP-E is submitted with the other builds. dev's old rule that forces Delta for per-user apps is superseded by lane P; the walk checks that Lakebase is used and no Delta fallback happens.

**Identity A:** `<AMR_EMAIL>` through the `my-uae` profile.

**Identity B (pending, Amr is asking for a second my-uae user):** the row stays NOT-RUN until `--profile2` is passed. The person signs in with their own browser. The login step, to run as that person, with the my-uae host (`<MY_UAE_HOST>`):

```
databricks auth login --host <MY_UAE_HOST> --profile my-uae-user2
```

Then the walk runs with `node walk.mjs --runner R3a --profile2 my-uae-user2 --mvp-e <MVP-E URL>`. A service principal is not a substitute: the per-user App resolves the signed-in person.

**Mapping rows (to create after Amr's OK; all writes):**

| Object | Content |
|---|---|
| `inspire_kinds.walk_rc7_access.walk_user_map` | table: `user_email STRING, brand STRING`. Rows: (`<AMR_EMAIL>`, `Golden Crumbs`), (`<identity B>`, `Sugar Shack`). |
| `inspire_kinds.walk_rc7_access.walk_user_sales` | CTAS copy of `inspire_kinds.walk_rc7.walk_multibrand_sales` (3,333 rows). A copy keeps MVP-C and the Discover run unaffected. |
| `inspire_kinds.walk_rc7_access.user_brand_filter(brand STRING)` | row-filter function: `RETURN EXISTS (SELECT 1 FROM inspire_kinds.walk_rc7_access.walk_user_map m WHERE m.user_email = current_user() AND m.brand = brand)` |
| row filter on `walk_user_sales` | `ALTER TABLE ... SET ROW FILTER user_brand_filter ON (brand)` |
| grants for identity B | USE CATALOG `inspire_kinds`; USE SCHEMA `inspire_kinds.walk_rc7_access`; SELECT on `walk_user_sales` and `walk_user_map`; EXECUTE on `user_brand_filter`. Nothing broader. |

**Expected results** (counts from the SQL above): identity A sees 76 Golden Crumbs rows and no Sugar Shack row; identity B sees 58 Sugar Shack rows and no Golden Crumbs row. Work count, KPIs, charts and Genie totals match each identity's count.

**Caveat:** the table owner (amr.ali) is subject to the row filter too, so identity A's count should also be 76. Verify with a read after the filter is set.

**Cleanup:** add these to `created_objects.md` when created. Drop order: filter, then function, then tables.
