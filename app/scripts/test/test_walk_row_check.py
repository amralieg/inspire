import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from walk_row_check import check

TODAY = datetime.date(2026, 12, 20)


def ledger(rid, text, state="BUILDING", date="2026-12-16"):
    return f"| {rid} | {date} | {text} | {state} | In Progress |\n"


class WalkRowCheck(unittest.TestCase):
    def names(self, text):
        return [n for _, n in check(text, TODAY)]

    def test_waiting_walk_past_age_is_flagged(self):
        self.assertIn("walk-waiting-past-age", self.names(ledger("REQ-1382", "fixwiz3 WAITING fix walk on the run")))

    def test_fresh_or_done_waiting_walk_is_kept(self):
        self.assertEqual(self.names(ledger("REQ-1382", "fixwiz3 WAITING fix walk", date="2026-12-20")), [])
        self.assertEqual(self.names(ledger("REQ-1382", "fixwiz3 WAITING fix walk", state="DONE")), [])

    def test_gated_dispatch_flagged_and_kept(self):
        self.assertIn("dispatch-gated-on-runs", self.names(ledger("REQ-1384", "relay dispatched walk445j gated on runs")))
        self.assertNotIn("dispatch-gated-on-runs", self.names(ledger("REQ-1384", "relay dispatched all")))

    def test_cleanup_owed_flagged_and_kept(self):
        self.assertIn("cleanup-owed", self.names(ledger("REQ-1386", "walkguard WAITING R06 not run; cleanup owed")))
        self.assertNotIn("cleanup-owed", self.names(ledger("REQ-1386", "cleanup finished")))

    def test_stuck_run_flagged_and_kept(self):
        self.assertIn("stuck-run-not-cancelled", self.names(ledger("REQ-1390", "Cancel stuck walk runs")))
        self.assertNotIn("stuck-run-not-cancelled", self.names(ledger("REQ-1390", "Cancelled walk runs")))

    def test_teardown_pending_flagged_and_kept(self):
        self.assertIn("walk-teardown-pending", self.names(ledger("REQ-1391", "next journey rows, then D-33 cleanup")))
        self.assertNotIn("walk-teardown-pending", self.names(ledger("REQ-1391", "cleanup done")))

    def test_rows_not_walked_flagged_and_kept(self):
        self.assertIn("walk-rows-not-walked", self.names(ledger("REQ-1393", "R03 generated App not walked; next review walk")))
        self.assertNotIn("walk-rows-not-walked", self.names(ledger("REQ-1393", "R03 walked")))


    def test_issue_close_recommended_open_flagged_and_kept(self):
        self.assertIn("issue-close-recommended-open", self.names(ledger("REQ-1187", 'rev074 DONE: recommend closing the issue')))
        self.assertNotIn("issue-close-recommended-open", self.names(ledger("REQ-1187", 'rev074 DONE: issue closed')))
        self.assertNotIn("issue-close-recommended-open", self.names(ledger("REQ-1187", 'rev074 DONE: recommend closing the issue', state="DONE")))


    def test_installer_wait_open_flagged_and_kept(self):
        self.assertIn("installer-wait-open", self.names(ledger("REQ-1188", 'walk072b WAITING: installer for a new scratch App')))
        self.assertNotIn("installer-wait-open", self.names(ledger("REQ-1188", 'walk072b installer finished')))
        self.assertNotIn("installer-wait-open", self.names(ledger("REQ-1188", 'walk072b WAITING: installer for a new scratch App', state="DONE")))


    def test_close_issue_awaits_ci_flagged_and_kept(self):
        self.assertIn("close-issue-awaits-ci", self.names(ledger("REQ-1193", 'close the issue when dev CI is green')))
        self.assertNotIn("close-issue-awaits-ci", self.names(ledger("REQ-1193", 'issue closed after CI')))
        self.assertNotIn("close-issue-awaits-ci", self.names(ledger("REQ-1193", 'close the issue when dev CI is green', state="DONE")))


    def test_no_row_walked_flagged_and_kept(self):
        self.assertIn("no-row-walked", self.names(ledger("REQ-1194", 'App running, no REQ-078 row walked')))
        self.assertNotIn("no-row-walked", self.names(ledger("REQ-1194", 'REQ-078 rows walked')))
        self.assertNotIn("no-row-walked", self.names(ledger("REQ-1194", 'App running, no REQ-078 row walked', state="DONE")))


    def test_discover_run_waiting_flagged_and_kept(self):
        self.assertIn("discover-run-waiting", self.names(ledger("REQ-1195", 'walkdevhi WAITING Discover run 55')))
        self.assertNotIn("discover-run-waiting", self.names(ledger("REQ-1195", 'walkdevhi Discover run done')))
        self.assertNotIn("discover-run-waiting", self.names(ledger("REQ-1195", 'walkdevhi WAITING Discover run 55', state="DONE")))


    def test_failed_run_compute_starting_flagged_and_kept(self):
        self.assertIn("failed-run-compute-starting", self.names(ledger("REQ-1196", 'walk072b WAITING installer (first run failed, compute STARTING)')))
        self.assertNotIn("failed-run-compute-starting", self.names(ledger("REQ-1196", 'installer first run failed, compute RUNNING')))
        self.assertNotIn("failed-run-compute-starting", self.names(ledger("REQ-1196", 'walk072b WAITING installer (first run failed, compute STARTING)', state="DONE")))


    def test_relay_id_without_public_row_flagged_and_kept(self):
        self.assertIn("relay-id-without-public-row", self.names(ledger("REQ-1203", 'walkc47 WAITING; REQ-C47-004 has no public ledger row')))
        self.assertNotIn("relay-id-without-public-row", self.names(ledger("REQ-1203", 'walkc47 REQ-C47-004 has a ledger row')))
        self.assertNotIn("relay-id-without-public-row", self.names(ledger("REQ-1203", 'walkc47 WAITING; REQ-C47-004 has no public ledger row', state="DONE")))


    def test_unwalked_req_pair_flagged_and_kept(self):
        self.assertIn("unwalked-req-pair", self.names(ledger("REQ-1206", 'WAITING install (REQ-585/620 not walked)')))
        self.assertNotIn("unwalked-req-pair", self.names(ledger("REQ-1206", 'install (REQ-585/620 walked)')))
        self.assertNotIn("unwalked-req-pair", self.names(ledger("REQ-1206", 'WAITING install (REQ-585/620 not walked)', state="DONE")))


    def test_walk_row_range_waiting_flagged_and_kept(self):
        self.assertIn("walk-row-range-waiting", self.names(ledger("REQ-1207", 'walk078b WAITING walk (rows R01-R09 both viewports)')))
        self.assertNotIn("walk-row-range-waiting", self.names(ledger("REQ-1207", 'walk078b walk done (rows R01-R09)')))
        self.assertNotIn("walk-row-range-waiting", self.names(ledger("REQ-1207", 'walk078b WAITING walk (rows R01-R09 both viewports)', state="DONE")))


    def test_walk_waiting_on_generated_app_flagged_and_kept(self):
        self.assertIn("walk-waiting-on-generated-app", self.names(ledger("REQ-1214", 'walk527 relay: walk 9 WAITING on generated App')))
        self.assertNotIn("walk-waiting-on-generated-app", self.names(ledger("REQ-1214", 'walk527 relay: walk 9 done')))
        self.assertNotIn("walk-waiting-on-generated-app", self.names(ledger("REQ-1214", 'walk527 relay: walk 9 WAITING on generated App', state="DONE")))


    def test_relay_id_missing_from_ledger_flagged_and_kept(self):
        bad = ledger("REQ-1211", "relay: REQ-C65-005 has no row")
        self.assertIn("relay-id-missing-from-ledger", self.names(bad))
        self.assertNotIn("relay-id-missing-from-ledger", self.names(bad + ledger("REQ-C65-005", "its own row")))
        self.assertNotIn("relay-id-missing-from-ledger", self.names(ledger("REQ-1211", "relay: REQ-C65-005 has no row", state="DONE")))


    def test_brief_without_the_delete_line_is_flagged_through_the_command(self):
        import tempfile
        from walk_row_check import main
        with tempfile.TemporaryDirectory() as d:
            good, bad, led = (os.path.join(d, n) for n in ("good.md", "bad.md", "ledger.md"))
            open(good, "w").write("Rule: delete what you created before you report DONE.\n")
            open(bad, "w").write("Goal: build it.\n")
            open(led, "w").write("")
            self.assertEqual(main(["--ledger", led, "--brief", good]), 0)
            self.assertEqual(main(["--ledger", led, "--brief", good, "--brief", bad]), 1)


if __name__ == "__main__":
    unittest.main()
