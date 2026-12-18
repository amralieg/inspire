# q1416 (REQ-1416, High, open)
REQ-1416 DUPLICATE 92c9a45ed superseded: row is the walk445m progress record for REQ-445, not a code defect. Its stated cause is environmental (walk App service principal lacked CAN_MANAGE on the scratch warehouse; fixed by a grant, "no repo change" per reports/c86/walk445m_result.md). The same walk-setup grant rule is already recorded in REQ-1117 (fixmvpperm1 075c3f2dc). Its remaining steps (R03/R04 post walks, uninstall walk, D-33) were carried by later walks walk445u/v/w (scratch/c98_walk445u ffba3b42a, walk445v 59679411e, walk445w 314fa6197), whose open findings are tracked there under REQ-445/REQ-1228.
Superseding rows: REQ-445 (parent), REQ-1117 (grant rule). No code change, no test change, no install, no live walk, no App/job created (nothing to delete under D-33).
NOT WORKED ON: R04 per-use-case value (walk445w product finding), R05 uninstall verdict (run 711069989745525), Medium or lower issues.
DONE d8bca11cb
