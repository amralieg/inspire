import os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from coordinator_conduct_check import heartbeat_gaps, main, rc_cut_blockers


class HeartbeatCadence(unittest.TestCase):
    def test_a_gap_over_fifteen_minutes_is_flagged(self):
        gaps = heartbeat_gaps(['2026-11-12T20:00:00Z', '2026-11-12T20:14:00Z', '2026-11-12T20:40:00Z'])
        self.assertEqual(len(gaps), 1)

    def test_a_steady_fifteen_minute_cadence_passes(self):
        self.assertEqual(heartbeat_gaps(['2026-11-12T20:00:00Z', '2026-11-12T20:15:00Z', '2026-11-12T20:30:00Z']), [])

    def test_cli_exits_nonzero_on_a_gap(self):
        with tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False) as f:
            f.write('2026-11-12T20:00:00Z\n2026-11-12T21:00:00Z\n')
        self.assertEqual(main(['--heartbeats', f.name]), 1)
        os.unlink(f.name)


LEDGER = '''| REQ-1 | a | b | DONE |  | ask | ev | RC2 |  | feature | - |
| REQ-2 | a | b | OPEN |  | ask | ev | RC2 |  | feature | - |
| REQ-3 | a | b | OPEN |  | ask | ev | not in RC2 scope |  | feature | - |
| REQ-4 | a | b | OUT |  | ask | ev | RC2 |  | feature | - |
'''


class RcCut(unittest.TestCase):
    def test_an_open_in_scope_row_blocks_the_cut(self):
        self.assertEqual(rc_cut_blockers(LEDGER), ['REQ-2'])

    def test_closed_and_out_of_scope_rows_pass(self):
        self.assertEqual(rc_cut_blockers(LEDGER.replace('| OPEN |  | ask | ev | RC2', '| DONE |  | ask | ev | RC2')), [])
