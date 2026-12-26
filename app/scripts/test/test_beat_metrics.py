import datetime, os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import beat_metrics as b

UTC = datetime.timezone.utc
NOW = datetime.datetime(2026, 12, 13, 4, 30, tzinfo=UTC)


class Beat(unittest.TestCase):
    # REQ-0811: every beat carries the measured close rate, an ETA from it, disk and burn including builders.
    def test_eta_from_measured_rate(self):
        closes = [NOW - datetime.timedelta(minutes=m) for m in (5, 20, 40, 50)]
        self.assertEqual(b.closed_rate(closes, NOW), 4.0)
        self.assertEqual(b.eta_hours(10, 4.0), {"hours": 2.5})

    def test_zero_rate_is_unknown_with_missing_input(self):
        self.assertIn("unknown", b.eta_hours(10, 0))

    def test_beat_line_has_all_four_figures(self):
        line = b.beat_line([NOW], 3, NOW, "/", 8.0, 4.0)
        for part in ("rate 1/h", "ETA 3.0h", "disk", "burn $12.0/h incl. builders"):
            self.assertIn(part, line)

    # REQ-0822: a row with a "by HH:MMZ" deadline that is not DONE past that time is reported late.
    def test_deadline_misses(self):
        rows = [("REQ-A", "2026-12-13T03:40Z", "close it by 04:22Z", "BUILDING"),
                ("REQ-B", "2026-12-13T03:40Z", "close it by 04:22Z", "DONE"),
                ("REQ-C", "2026-12-13T03:40Z", "close it by 05:00Z", "BUILDING")]
        self.assertEqual(b.deadline_misses(rows, NOW), ["REQ-A"])


if __name__ == "__main__":
    unittest.main()
