import json
import os
import sys

AGENT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(AGENT, "agent"))

import gen_notebooks  # noqa: E402


def test_req_1480_the_generator_refuses_a_library_whose_notebook_installs_packages_at_run_time(monkeypatch, capsys):
    real = gen_notebooks.expected()
    assert gen_notebooks.installers(real) == []
    planted = json.loads(real[gen_notebooks.FULL_NOTEBOOK])
    planted["cells"][gen_notebooks.CELL]["source"] = planted["cells"][gen_notebooks.CELL]["source"] + ["\n%pip install foo\n"]
    monkeypatch.setattr(gen_notebooks, "expected", lambda: {**real, gen_notebooks.FULL_NOTEBOOK: json.dumps(planted)})
    assert gen_notebooks.main(["check"]) == 1
    assert "installs packages at run time" in capsys.readouterr().out
    assert gen_notebooks.main(["write"]) == 1


def test_req_1480_the_real_generated_notebooks_install_nothing():
    assert gen_notebooks.main(["check"]) == 0
