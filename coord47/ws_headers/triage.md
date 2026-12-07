WORKSTREAM TRIAGE, BASE lane/c47_integ30 (ffd03fb1), LEDGER ROWS C47-TRI-01 C47-TRI-02 C47-TRI-04, REPORT TO inspire coordinator 47 3518174583374940
Title: inspire WS-TRIAGE 47.9. Results branch: inspire-ops `state/c47-triage`, file `coord47/ws/triage.md`.
Goal: sort the 330 git branches of the inspire repo that are not yet part of the integration lane (list: inspire-ops `state/coord47:coord47/branch_inventory.tsv`, rows marked UNMERGED) into four groups, so coordinator 47 knows which ones still carry work worth merging:
1. MERGE: a real change that is not on lane/c47_integ30 yet: give branch, SHA, REQ ids, files touched, likely merge conflicts.
2. ALREADY IN: the same change is already on the integration lane under another name: name that commit (compare with `git cherry`, `git patch-id` or by reading both changes).
3. NOT FOR MERGE: temporary branches such as test-first checks, temporary snapshots and one-off chart renders whose content lives elsewhere.
4. NOTES ONLY: branches that only add audit notes (.md); list the notes that should change a ledger row.
For each MERGE branch that is still useful but needs rework, write a short builder brief in `coord47/ws/triage_briefs/`.
Order: first the 151 branches pushed since 2026-11-30 (lane/c41..c46, scratch/*, wip/c41/*), then older ones by prefix. The audit `coord47/audit_0734Z_branch_status.txt` and `coord47/audit_0734Z_starter_prompt.md` section 2 have first guesses (for example c46_rename2/3 replaced by rename4, w43-colour by c46_colour, w89-ci by w89b-ci, c46_slow by slow2); confirm each by comparing the changes.
This workstream only reads the inspire repo: no pushes to inspire; never delete or rewrite any branch. Split the prefixes across your builders. Send coordinator 47 the MERGE list for the recent 151 as soon as it is ready.
