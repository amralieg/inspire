import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import use_case_label  # noqa: E402


def test_filter_label_added_to_use_case_name_once():
    assert use_case_label.with_label("Churn model", "EMEA") == "Churn model (EMEA)"
    assert use_case_label.with_label("Churn EMEA", "EMEA") == "Churn EMEA"
    assert use_case_label.unlabelled(["a", "b EMEA"], "EMEA") == ["a"]
