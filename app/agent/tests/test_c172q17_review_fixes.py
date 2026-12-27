import re
import sys
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
APP = REPO / "app"
sys.path.insert(0, str(APP / "scripts"))
import ledger_conduct_check as c  # noqa: E402


def comment_lines(path):
    return [l for l in path.read_text(encoding="utf-8").splitlines() if re.match(r"\s*#(?!!)", l)]


class C172Q17(unittest.TestCase):
    def test_b01_publish_refusal_test_has_no_comments(self):
        self.assertEqual(comment_lines(APP / "agent/tests/unit/ledger_publish_refusal_test.py"), [])

    def test_b05_premerge_gate_has_no_added_conduct_comment(self):
        self.assertNotIn("REQ-0865", (APP / "scripts/premerge-check.sh").read_text(encoding="utf-8"))

    def test_b11_claude_md_eta_rule_has_no_filler_clause(self):
        self.assertNotIn("so it stays unknown", (REPO / "CLAUDE.md").read_text(encoding="utf-8"))

    def test_b13_conduct_check_tail_is_free_for_a_stacked_branch(self):
        src = (APP / "scripts/conduct_check.py").read_text(encoding="utf-8")
        tail = src[src.index('CHECKS["beat_cost_breach"]'):src.index("def violations(")]
        self.assertNotIn("burn_unscouted", tail)
        self.assertNotIn("selfwake_not_scout", tail)

    def test_b10_d_gap_1_covers_the_out_parenthesis_variant_status(self):
        bare = "| REQ-80 | a | b | OUT (stale triage) | no cite |\n"
        cited = "| REQ-81 | a | b | OUT (decided D-G54-4) | x |\n| REQ-82 | a | b | OUT (Amr decision: drop) | x |\n"
        other = "| REQ-83 | a | b | OUTSIDE | x |\n"
        self.assertEqual(c.out_without_cited_reason(bare + cited + other), ["REQ-80"])

    def test_b08f_version_from_entry_expression_exists_once(self):
        src = (APP / "frontend/src/lib/implementWizard.js").read_text(encoding="utf-8")
        self.assertEqual(len(re.findall(r"spec_version \?\? (?:live|row\?)\.spec_version", src)), 1)


if __name__ == "__main__":
    unittest.main()
