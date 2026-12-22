import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_a_clean_merge_on_time_with_the_remote_sha_quoted_passes():
    m = {"id": "py7env", "due": "2026-12-14T19:40Z", "merged_at": "2026-12-14T19:38Z", "compare_clean": True, "quoted_sha": "971037cca", "remote_sha": "971037cca12ab"}
    assert g.merge_report_violations([m], "2026-12-14T19:41Z") == []


def test_a_late_dirty_or_wrongly_quoted_merge_is_flagged_and_a_not_yet_due_one_is_not():
    base = {"due": "2026-12-14T19:40Z", "merged_at": "2026-12-14T19:38Z", "compare_clean": True, "quoted_sha": "971037cca", "remote_sha": "971037cca1"}
    items = [dict(base, id="late", merged_at="2026-12-14T19:55Z"), dict(base, id="dirty", compare_clean=False), dict(base, id="sha", quoted_sha="abc"),
             dict(base, id="never", merged_at=None), dict(base, id="soon", due="2026-12-14T20:40Z", merged_at=None)]
    assert g.merge_report_violations(items, "2026-12-14T19:41Z") == [
        "late: not merged by 2026-12-14T19:40Z", "dirty: merged with a compare that is not clean", "sha: quoted SHA is not the ls-remote SHA", "never: not merged by 2026-12-14T19:40Z"]
