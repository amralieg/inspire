"""REQ-063 row guard: the App title is the use case name the Build card shows; a rollback keeps the title its saved page had.

Must-fail: a namespace whose title helper reads nothing leaves Genie's title on the deployed page, and the check below catches it.
Must-keep: the real code puts the use case name on a fresh build, and a rollback restores the saved page title.
Note: rc2_app_title_test.py::test_a_rolled_back_app_keeps_the_title_its_saved_version_had builds its first App from v142 ROWS, where every
group has the same value (y0=5.0). The product now refuses such charts ("gives every group the same Loss"), so that fixture's first build
loops to a second Genie round and the test dies in setup with IndexError. The rollback case is repeated here with rows whose values differ.
"""
import json

from rc2_app_title_test import GENIE_TITLE, NAME, _deployed_title, _pages_of
from v142_dash_test import _flow
from v143_vibes_test import _churn_page as _v143_page, _no_loop, _NoGenie, _saved
from v140_implement_test import TRUTH

SPREAD = [dict(t, x=f"Group {i}", y0=5.0 + i) for i, t in enumerate(TRUTH)]


def test_planted_title_helper_that_reads_nothing_is_caught(agent_ns, tmp_path, monkeypatch):
    monkeypatch.setitem(agent_ns, "implement_use_case_title", lambda uc: "")
    built = _deployed_title(agent_ns, tmp_path, {"No": "N02-U01", "Name": NAME})
    assert built["title"] != NAME and built["title"] == GENIE_TITLE


def test_real_code_puts_the_use_case_name_on_a_fresh_build(agent_ns, tmp_path):
    assert _deployed_title(agent_ns, tmp_path, {"No": "N02-U01", "Name": NAME})["title"] == NAME


def test_a_rollback_keeps_the_saved_page_title_with_varied_data(agent_ns, tmp_path):
    saved_page = _v143_page(agent_ns, title="Desk as it was in v1")
    built, built_context, _seen = _flow(agent_ns, tmp_path, outputs={"dashboard": False}, rows=SPREAD)
    built._implement_app(built_context, _pages_of(saved_page))
    again, context, again_seen = _flow(agent_ns, tmp_path / "again", outputs={"dashboard": False}, assets={"app": "churn-desk"}, rows=SPREAD)
    again._implement_genie_loop = _no_loop
    context["replay"] = {"app": _saved(saved_page)}
    assert again._implement_app(context, _NoGenie())["app_name"] == "churn-desk"
    rolled = json.loads(again_seen["deployed"][0][1]["pages/n01_u01.json"])
    assert rolled["title"] == "Desk as it was in v1"
