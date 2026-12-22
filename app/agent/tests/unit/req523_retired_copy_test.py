import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import retired_copy_gate as g  # noqa: E402


def test_removed_refine_score_box_text_is_flagged_when_it_returns(tmp_path):
    (tmp_path / "ok.jsx").write_text("<p>Fine</p>\n")
    assert g.retired_hits(tmp_path) == []
    (tmp_path / "bad.jsx").write_text("<p>Refine its score to 7 so the order follows the value?</p>\n")
    assert [h.rsplit(":", 2)[1:] for h in g.retired_hits(tmp_path)] == [["1", "Refine its score"]]
    assert g.retired_hits(tmp_path / "missing") == []


def test_current_source_has_no_retired_copy():
    assert g.retired_hits(Path(__file__).resolve().parents[3]) == []
