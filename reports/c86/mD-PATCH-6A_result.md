# mD-PATCH-6A
Row D-PATCH-6A (Medium, OPEN): a customer-side workaround from 11-17 (reinstall with INSPIRE_SCHEMA empty, give the App's service principal Can Query on a Claude chat endpoint), tagged "REQ-405 unblock". It asks for no code change of its own.
Both halves are already in origin/dev (85941850f): INSPIRE_SCHEMA is empty by default (inspire_installer.py:43), and the installer grants CAN_QUERY on every chat model the agent roster can pick (app/installer/inspire_setup.py:2403-2428, commits 64808f835, a94119ca2, 9898287dc, a8f8b3cdf under REQ-405, which the ledger marks DONE with a live pass on 11-19). The schema-mode run-as-me regression is tracked separately as REQ-409 (OPEN), not in this row.
Closing grep: grep -n "CAN_QUERY" app/installer/inspire_setup.py (grant sites at 2403-2428); git log origin/dev --grep REQ-405 lists the fixes. No D-PATCH-6A commit exists. I changed no code, so there is no fail-first test and no live walk. I created no App, job or other asset, so D-33 has nothing to delete.
D-PATCH-6A DUPLICATE scratch/c98_mD-PATCH-6A 85941850f superseded by REQ-405 (DONE); schema-mode part is REQ-409
DONE 85941850f
