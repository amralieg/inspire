# fixaud14: REQ-AUD-14 (High, OPEN, ask SES-19)

Requirement: update the Inspire deck that replaces go/inspire. At most 20 slides, under 20 MB, fresh white screenshots, a link to save the generated PDF/infographic, new features with walkthrough GIFs, a value-saved slide, a bottom-up mission slide, and assets in a Drive folder. Update the Drive file in place.
Check: open the Drive deck and count slides, size and screenshot freshness. There is no repo artifact to test.

Evidence: ledger.md:1116 (the deck URL was removed from the row); audit/W74_rows.md:40 marks it "NOT MET ... Drive deck, not a repo artifact (NEEDS-LIVE/human)". No code path or test can meet it. SES-19 appears nowhere in the repo.

REQ-AUD-14 BLOCKED needs the deck URL (removed from ledger) plus fresh walkthrough GIFs and screenshots (walks are a non-goal here); an in-place edit of a shared Drive file is outward-facing.

Question for coordinator, two readings:
1. (Recommended) Treat it as a human/Drive task. A builder with the deck URL and the latest walk screenshots/GIFs, loading skill deck-builder, edits the existing Drive file in place. The ledger row gets the URL back, and the coordinator schedules a walk that supplies the assets.
2. Close it as out of repo scope and keep it in amr-asks.sh as a human step.

BLOCKED deck URL missing, assets need walks (non-goal), Drive in-place edit is outward-facing
