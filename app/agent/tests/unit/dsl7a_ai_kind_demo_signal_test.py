"""D-SL-7A (Amr): every new AI kind gets a planted demo-signal generator; the one-check-per-kind demo rule stays.
Row-named proof on the real generator cell: each of the 11 AI kinds has exactly one check that passes on the planted data and
FAILS when that kind's planted signal is taken out of the data (the planted-break data is a copy; src is untouched)."""
import copy
import json
import pathlib

import numpy as np
import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2]
DEMO = ROOT.parent / "dbx_generate_demo_data.py"
KINDS = ROOT / "agent" / "app_shell" / "kinds.json"

AI_KINDS = ["Watch and act agent", "Exception workflow agent", "Outreach agent", "Root-cause agent", "Written commentary",
            "Taxonomy mapping", "Lookalikes", "Cross-domain assistant", "AI entity matching", "AI next best action", "AI data agent"]


@pytest.fixture(scope="module")
def gen():
    cells = [c for c in DEMO.read_text().split("# COMMAND ----------") if "def _kind_signal_frames(" in c]
    assert len(cells) == 1
    ns = {}
    exec(compile(cells[0], str(DEMO), "exec"), ns)
    return ns


@pytest.fixture(scope="module")
def bundle(gen):
    return gen["_kind_signal_frames"]()


def _edit(bundle, table, fn):
    broken = copy.deepcopy(bundle)
    broken["tables"][table]["frame"] = fn(broken["tables"][table]["frame"].copy())
    return broken


def _set(column, value):
    def fn(frame):
        frame[column] = value
        return frame
    return fn


def _no_open(frame):
    frame["case_status"] = "closed"
    return frame


def _few_open(frame):
    keep = frame.index[frame["case_status"] == "open"][:30]
    frame["case_status"] = np.where(frame.index.isin(keep), "open", "closed")
    return frame


def _two_churned(frame):
    frame["is_churned"] = np.where(frame.index.isin(frame.index[:2]), "Y", "N")
    return frame


def _short_history(frame):
    weeks = sorted(frame["week_start"].unique())
    return frame[frame["week_start"].isin(weeks[:60])]


def _no_near_dups(frame):
    return frame[~frame["street_address"].str.endswith(" St")]


def _blank_comment(b):
    broken = copy.deepcopy(b)
    broken["tables"]["orders"]["columns"]["freight_cost"] = ""
    return broken


BREAKS = {
    "Watch and act agent": lambda b: _edit(b, "cases", lambda f: f.assign(due_at=f["due_at"].max() + (f["due_at"].max() - f["due_at"].min()))),
    "Exception workflow agent": lambda b: _edit(b, "cases", _few_open),
    "Outreach agent": lambda b: _edit(b, "customers", _set("offer_outcome", "declined")),
    "Root-cause agent": lambda b: _edit(b, "customers", _set("support_contacts_12m", 3)),
    "Written commentary": lambda b: _edit(b, "items", _set("category", "Category B")),
    "Taxonomy mapping": lambda b: _edit(b, "cases", _set("complaint_text", "nothing to map here")),
    "Lookalikes": lambda b: _edit(b, "customers", _two_churned),
    "Cross-domain assistant": lambda b: _edit(b, "customers", _set("customer_tier", "one")),
    "AI entity matching": lambda b: _edit(b, "customers", _no_near_dups),
    "AI next best action": lambda b: _edit(b, "customers", _set("offer_outcome", "accepted")),
    "AI data agent": _blank_comment,
}


def test_the_eleven_ai_kinds_are_registered_and_each_has_exactly_one_check(gen, bundle):
    labels = {k["label"] for k in json.loads(KINDS.read_text())["kinds"]}
    checks = gen["_kind_signal_checks"](bundle)
    assert set(AI_KINDS) <= labels and set(AI_KINDS) <= set(checks)
    assert set(BREAKS) == set(AI_KINDS)


@pytest.mark.parametrize("label", AI_KINDS)
def test_must_keep_the_planted_signal_passes_its_check(gen, bundle, label):
    r = gen["_kind_signal_checks"](bundle)[label]
    assert r["ok"] and r["detail"], f"{label}: {r}"


@pytest.mark.parametrize("label", AI_KINDS)
def test_must_fail_the_check_fails_when_the_planted_signal_is_taken_out(gen, bundle, label):
    r = gen["_kind_signal_checks"](BREAKS[label](bundle))[label]
    assert not r["ok"], f"{label} still passes without its planted signal: {r['detail']}"
