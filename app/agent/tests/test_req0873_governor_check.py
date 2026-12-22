import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import governor_check as g  # noqa: E402


def test_six_walks_spread_two_two_two_pass_and_the_three_required_posts_are_listed():
    plan = [{"workspace": w} for w in "aabbcc"]
    assert g.plan_violations(plan, list("abc")) == []
    assert g.REQUIRED_POSTS["REQ-0873"] == ("walk_plan", "burn", "new_failure_count")


def test_seven_walks_and_a_lopsided_spread_are_flagged_and_a_missing_burn_post_is_named():
    out = g.plan_violations([{"workspace": "a"}] * 7, list("abc"))
    assert out == ["7 walks, cap is 6", "walks not spread over the workspaces: 7/0/0"]
    posts = [{"kind": "walk_plan", "at": "2026-12-13T16:20Z"}, {"kind": "new_failure_count", "at": "2026-12-13T16:25Z"}]
    assert g.missing_posts("REQ-0873", posts, "2026-12-13T16:30Z", "2026-12-13T16:30Z") == ["burn not posted by 2026-12-13T16:30Z"]
