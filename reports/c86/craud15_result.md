# craud15 (REQ-AUD-15)

REQ-AUD-15 FAIL no-artifact: origin/dev feb9e7a59 has no commit naming REQ-AUD-15 (git log origin/dev --grep REQ-AUD-15 is empty). The only repo mention is the ledger row (app/docs/requirements/ledger.md:1093), which says "legal document, not product code; tracked here only".
Closing grep: no file in the tree holds the legal text (terms, licence-for-clients, support model, perimeter, "initially 20"). Only LICENSE (Apache 2.0) and app/agent/LICENSE exist; neither has a perimeter, KPMG or support clause. So there is no code path or test to fix, and no code or test change was made.
The edits (AI only inside the Databricks perimeter, no data/metadata distinction, licence "initially 20" clients with no customer list, support as-is with defects as repo issues, suggestion mode, repo URL github.com/databricks-industry-solutions/inspire-ai, no competitor names, no version) apply to a document outside this repo. I was not given its location. Editing a shared legal document is also outward-facing, so I did not search for it or touch it.
APP: none (no code commit)
BLOCKED needs the location of the legal document (Drive or Confluence link) for REQ-AUD-15, or the coordinator re-scopes the row as not a code row
