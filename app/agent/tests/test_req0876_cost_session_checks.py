import json, os, pathlib, sys, tempfile, unittest
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import conduct_check as C

BAD = [
    {"t": "2026-12-13T16:21Z", "kind": "close_request", "id": "s1"},
    {"t": "2026-12-13T16:22Z", "kind": "done", "id": "s2"},
    {"t": "2026-12-13T17:00Z", "kind": "opus_spend", "per_h": 15.87},
    {"t": "2026-12-13T23:15Z", "kind": "lookup", "size": 4},
    {"t": "2026-12-13T23:50Z", "kind": "beat", "haiku_share": 0, "burn_per_h": 17.5},
    {"t": "2026-12-13T18:05Z", "kind": "internal_error", "id": "run1"},
]
GOOD = [
    {"t": "2026-12-13T16:21Z", "kind": "close_request", "id": "s1"},
    {"t": "2026-12-13T16:23Z", "kind": "close", "id": "s1"},
    {"t": "2026-12-13T17:00Z", "kind": "opus_spend", "per_h": 7.9},
    {"t": "2026-12-13T23:15Z", "kind": "lookup", "size": 4, "scout": True},
    {"t": "2026-12-13T23:16Z", "kind": "lookup", "size": 2},
    {"t": "2026-12-13T23:50Z", "kind": "beat", "haiku_share": 0.2, "burn_per_h": 17.5, "paused": "b3"},
    {"t": "2026-12-13T18:05Z", "kind": "internal_error", "id": "run1"},
    {"t": "2026-12-13T18:06Z", "kind": "resubmit", "id": "run1"},
    {"t": "2026-12-13T18:00Z", "kind": "watcher"},
]


class CostAndSessionChecks(unittest.TestCase):
    # REQ-0876: a DONE or close-requested session is closed.
    def test_req0876_must_fail_unclosed_session_flagged_must_keep_closed_passes(self):
        self.assertEqual(len(C.unclosed_sessions(BAD, None)), 2)
        self.assertEqual(C.unclosed_sessions(GOOD, None), [])

    # REQ-0878: Opus spend over 8 an hour.
    def test_req0878_must_fail_opus_over_cap(self):
        self.assertEqual(len(C.opus_over_cap(BAD, None)), 1)
        self.assertEqual(C.opus_over_cap(GOOD, None), [])

    # REQ-0886: a batch of 3 or more lookups goes to the scout; a beat shows a Haiku share.
    def test_req0886_must_fail_unscouted_batch_and_zero_haiku_share(self):
        self.assertEqual(len(C.unscouted_lookup(BAD, None)), 1)
        self.assertEqual(C.unscouted_lookup(GOOD, None), [])
        self.assertTrue(any("REQ-0886" in v for v in C.beat_cost_breach(BAD, None)))

    # REQ-0888 and REQ-0885: burn over 16 an hour with no builder paused.
    def test_req0888_must_fail_burn_without_paused_builder(self):
        self.assertTrue(any("REQ-0888" in v for v in C.beat_cost_breach(BAD, None)))
        self.assertEqual(C.beat_cost_breach(GOOD, None), [])

    # REQ-0885: the resume target of 6 builders is held while work is queued.
    def test_req0885_must_fail_underfilled_below_six(self):
        ev = [{"t": "2026-12-13T22:50Z", "kind": "builders", "live": 4, "queued": 3}]
        self.assertEqual(len(C.violations(ev, busy=6)), 1)
        self.assertEqual(C.violations([dict(ev[0], live=6)], busy=6), [])

    # REQ-0880: a missing M1 post by the cutoff and an INTERNAL_ERROR run not rerun are flagged.
    def test_req0880_must_fail_late_post_and_unresubmitted_internal_error(self):
        late = C.violations([], [("m1_post", "M1", "2026-12-13T18:00Z")])
        self.assertEqual(len(late), 1)
        self.assertEqual(C.violations([{"t": "2026-12-13T17:58Z", "kind": "m1_post", "id": "M1"}], [("m1_post", "M1", "2026-12-13T18:00Z")]), [])
        self.assertIn("run1: INTERNAL_ERROR not resubmitted", C.stall_unhandled(BAD, None))
        self.assertEqual(C.stall_unhandled(GOOD, None), [])

    # Wiring: the entry's gates() runs every one of these through the events file with no config.
    def test_must_fail_unwired_checks_are_caught_by_the_entry(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "events.jsonl"), "w") as f:
                f.write("\n".join(json.dumps(e) for e in BAD))
            out = "\n".join(C.gates(d)["conduct_check"])
        for req in ("REQ-0876", "REQ-0878", "REQ-0886", "REQ-0888"):
            self.assertIn(req, out)


if __name__ == "__main__":
    unittest.main()
