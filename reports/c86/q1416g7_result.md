# q1416g7 (REQ-1416, High, open)
REQ-1416 DUPLICATE scratch/c98_q1416g7 superseded: the ledger row is the walk445m progress record for REQ-445, not a code defect. Its stated cause is environmental (the walk App service principal lacked CAN_MANAGE on the scratch warehouse; fixed by a grant, no repo change). The same grant rule is already recorded in REQ-1117 (fixmvpperm1 075c3f2dc). Remaining steps (R03/R04 post walks, uninstall walk, D-33) were carried by walk445u/v/w (scratch/c98_walk445u ffba3b42a, walk445v, walk445w), tracked under REQ-445/REQ-1228. Same conclusion as the earlier builder q1416 (61937dcdf on scratch/c98_q1416).
Superseding rows: REQ-445 (parent), REQ-1117 (grant rule). No code change, no test change, no install, no live walk, no App/job created (nothing to delete under D-33).
NOT WORKED ON: R04 per-use-case value, R05 uninstall verdict, Medium or lower issues.
DONE 8b988f438
