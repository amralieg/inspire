import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
import retired_copy_gate as g  # noqa: E402


def test_visible_genie_code_wording_is_flagged_but_stored_keys_are_not(tmp_path):
    (tmp_path / "keys.js").write_text("const h = uc['Has Genie Code'];\nconst S = { 'Genie Code': 'Notebook' };\n")
    assert g.retired_hits(tmp_path) == []
    (tmp_path / "title.jsx").write_text("<h2>Strategy report using Genie Code</h2>\n")
    assert [h.rsplit(":", 1)[1] for h in g.retired_hits(tmp_path)] == ["Genie Code"]
