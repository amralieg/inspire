# fix189v: REQ-189 V02, V03 rewalk
CHECK: the walk script already waits for a running build (walk189.mjs --waitbtn MIN polls the disabled rebuild button every 15 s), so no script defect and no new test; it only fails after the wait runs out.
CHECK: the App's service principal still has a running build: run 818394187126204 (MVP build, task inspire_notebook RUNNING, started about 23 min before this check), plus a preview validation run 962990228810130. The rebuild button stays disabled until they end.
REQ-189_V02_send BLOCKED build run 818394187126204 of the App's service principal is still running
REQ-189_V03_shows_desktop BLOCKED needs V02
REQ-189_V03_shows_laptop BLOCKED needs V02
CLEANUP (D-33) NOT done, kept for the rewalk: Apps inspire-c80-walk634n, inspire-live-walk-customer-v6; workspace folders c87_fix189t_install, c87_fix189t, c88_fix189u. Created no job, alert, dashboard or Genie space.
NEXT: when run 818394187126204 and 962990228810130 are TERMINATED, rewalk: walk189.mjs --phase vibe --queued --waitbtn 4 --vp desktop, then --vp laptop, then --phase show --marker QUOKKA, session 1797298138018922157; then the cleanup.
WAITING 818394187126204 rewalk V02/V03 once the build run ends
