import types

SETTINGS = [{"name": "act_now_amount", "kind": "number"}, {"name": "fdr_alpha", "kind": "number"}, {"name": "run_scope", "kind": "choice"}]


def preview_check(agent_ns, cells):
    owner = next(v for v in agent_ns.values() if isinstance(v, type) and "_implement_formula_problems" in vars(v))
    stub = types.SimpleNamespace(_implement_genie_cells=lambda path, purpose: cells)
    return owner._implement_formula_problems(stub, "/nb")


def run_cell(settings_read=True):
    return ("cell 1", "INSPIRE_RUN = " + repr({"settings_read": settings_read, "settings": SETTINGS}) + "\n")


def test_a_notebook_that_never_reads_an_exposed_setting_is_refused_before_the_preview_run(agent_ns):
    body = ("cell 4", "act_now_amount = 10\nfdr_alpha = 0.05\ndef run_use_case():\n    return act_now_amount * 2\n")
    [problem] = preview_check(agent_ns, [run_cell(), body])
    assert "no step of this notebook reads fdr_alpha" in problem and "act_now_amount" not in problem


def test_a_notebook_that_reads_every_setting_runs_and_an_unruled_run_is_not_checked(agent_ns):
    body = ("cell 4", "def run_use_case():\n    return act_now_amount * inspire_accepted('fdr_alpha')\n")
    assert preview_check(agent_ns, [run_cell(), body]) == []
    assert preview_check(agent_ns, [run_cell(False), ("cell 4", "def run_use_case():\n    return 1\n")]) == []
