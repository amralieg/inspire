"""REQ-012 (c139g17): the top filters show the same grouping as the Work filters, and the grouping picked in the wizard.

Runs the real wizard setting -> implement_app_page -> list_column_filters path. The must-fail case runs the same predicate on a planted mutation of
shell_sql.list_column_filters (grouping columns no longer added as top filters) and shows it caught."""
import os
import sys
import types

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SERVER = os.path.join(os.path.dirname(ROOT), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql  # noqa: E402

PICKED = "channel, return_reason"


def returns_page():
    shown = [("channel", "Channel"), ("return_reason", "Return reason"), ("category", "Category")]
    page = {"version": 1, "id": "n09_u03", "use_case_id": "N09-U03", "title": "Costliest return reasons", "datasets": [], "filters": [],
            "kpis": [], "charts": [], "tables": [], "result_table": "main.shop.returns_out",
            "records": {"title": "Plan", "key": "record_key", "label": "entity_label", "rank": "rank",
                        "columns": [{"column": c, "format": "text", "label": l} for c, l in shown],
                        "column_filters": [{"column": c} for c, _ in shown]}}
    return page


def wizard_setting(value):
    return [{"name": "group_by", "source": "widget", "kind": "choice", "many": True, "group": "scope", "default": value,
             "choices": ["channel", "return_reason"], "solo": ["all"]}]


def top_is_wizard_grouping(agent_ns, mod, picked=PICKED, only_category=False):
    """True when the top filters are exactly the wizard's grouping columns, each with the Work list label, on the same Work list columns."""
    page = agent_ns["implement_app_page"](returns_page(), "N09-U03", {}, "main.shop.returns_out", wizard_setting(picked), shell_sql=shell_sql)
    if only_category:  # a saved page whose list names only one other filter: the grouping alone must add the top filters
        page["records"]["column_filters"] = [{"column": "category"}]
        for c in page["records"]["columns"]:  # a code column gets no filter of its own from its format, so only the grouping adds one
            c["format"] = "text" if c["column"] == "category" else "code"
    wanted = sorted(n.strip() for n in picked.split(","))
    shown = mod.list_shown(page["records"])
    filters = mod.list_column_filters(page)
    top = [f for f in filters if f.get("grouping")]
    return (sorted(f["column"] for f in top) == wanted
            and all(f["label"] == shown[f["column"]][0] for f in top)
            and all(f["type"] == "multi_select" for f in top)
            and sorted(g["column"] for g in page["grouping"]["group_by"]) == wanted)


def mutated(old, new):
    src = open(shell_sql.__file__, encoding="utf-8").read()
    assert old in src, "the mutation target moved"
    mod = types.ModuleType("shell_sql_mutant")
    mod.__file__ = shell_sql.__file__
    exec(compile(src.replace(old, new, 1), shell_sql.__file__, "exec"), mod.__dict__)
    return mod


def test_req012_must_keep_top_filters_are_the_wizard_grouping(agent_ns):
    assert top_is_wizard_grouping(agent_ns, shell_sql)
    assert top_is_wizard_grouping(agent_ns, shell_sql, "return_reason")
    assert top_is_wizard_grouping(agent_ns, shell_sql, only_category=True), "grouping columns a saved list names no filter for are still added as top filters"


@pytest.mark.parametrize("old,new", [
    ('dict(f, grouping=True) if f["column"].lower() in wanted and f["type"] == "multi_select" else f', "f"),
    ('grouped.append({"column": column, "type": "multi_select", "label": label, "grouping": True})', 'grouped.append({"column": column, "type": "multi_select", "label": label})'),
    ('wanted = {g["column"].lower() for g in entries}', "wanted = set()"),
])
def test_req012_must_fail_a_top_bar_that_drops_the_grouping_is_caught(agent_ns, old, new):
    mod = mutated(old, new)
    assert not (top_is_wizard_grouping(agent_ns, mod) and top_is_wizard_grouping(agent_ns, mod, only_category=True))
