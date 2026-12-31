from pathlib import Path

ASSET = Path(__file__).resolve().parents[2] / "agent" / "app_shell" / "result_history.txt"
CAP = "        act_now = min(act_now, max(INSPIRE_FULL_SHARE_ACT_MIN, -(-passed * INSPIRE_FULL_SHARE_ACT_PERCENT // 100)))\n"


def _cuts(agent_ns, planted):
    start = ASSET.read_text().index("def inspire_share_cuts(value):")
    text = ASSET.read_text()[start:]
    text = text[:text.index("\n\n\ndef ")]
    assert CAP in text
    if planted:
        text = text.replace(CAP, "        pass\n")
    scope = dict(agent_ns)
    exec(text, scope)
    return scope["inspire_share_cuts"]


def _value(agent_ns):
    names = agent_ns["INSPIRE_SHARE_NAMES"]
    return {"passed": 100, "shares": {names[0]: "0.6", names[1]: "0.4", **{n: "0" for n in names[2:]}}}


def test_req536_must_keep_a_fully_flagged_list_acts_on_the_top_fifth(agent_ns):
    assert _cuts(agent_ns, False)(_value(agent_ns)) == (20, 100)


def test_req536_must_fail_a_copy_without_the_cap_acts_on_every_flagged_row(agent_ns):
    assert _cuts(agent_ns, True)(_value(agent_ns)) == (60, 100)
