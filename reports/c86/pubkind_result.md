REQ-0048 ON-DEV: ledger_publish.py --kinds <tsv> adds Kind and Severity columns and a "Ledger totals" line in Hand-off; ledger_leak_gate_test.py 34 passed (2 new tests red on origin/dev, no-kinds must-keep green); noCompanyNames 11/11; notebook cmp ok, bundle leaves no diff; real sidecar parsed: 1491 ids, features 136/597 done, issues 342/894 done, open issues Critical 22, High 163, Medium 267, Low 43, Very Low 57, unlabelled 0.
APP fef373087
Not run: no live walk (script-only change, no UI); no assets created. ledger.md not regenerated.
Coordinator command: INSPIRE_LEDGER_PRIVATE_NAMES=<private-names-file> python3 app/scripts/ledger_publish.py --ledger <working-copy> --scope <scope-file> --kinds <kinds.tsv>
DONE 5eb766da1
