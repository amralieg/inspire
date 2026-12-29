import pathlib
import re

APP = pathlib.Path(__file__).resolve().parents[2]
LEDGER = (APP / "docs" / "requirements" / "ledger.md").read_text(encoding="utf-8")


def row(req):
    return next(l for l in LEDGER.splitlines() if l.startswith(f"| {req} |"))


def test_4h_req_437_is_superseded_by_req_544_and_544_is_done():
    r437, r544 = row("REQ-437"), row("REQ-544")
    assert re.search(r"\| SUPERSEDED \|", r437)
    assert "REQ-544" in r437 and "D-G17-6" in r437
    assert re.search(r"\| DONE \|", r544)


def test_4d_the_v144_empty_target_loop_is_kept_as_decided():
    lines = (APP / "agent" / "tests" / "unit" / "v144_contract_test.py").read_text(encoding="utf-8").splitlines()
    i = next(n for n, l in enumerate(lines) if l.startswith("def test_a_run_never_adds_the_action_columns_every_table_this_version_builds_has"))
    assert lines[i + 1].strip() == "for target in ():"


def test_req_645_is_done_and_the_app_token_sends_access_requests():
    assert re.search(r"\| DONE \|", row("REQ-645"))
    assert "REQ-645" in (APP / "backend" / "lib" / "accessRequest.js").read_text(encoding="utf-8")


def test_d_g17_6_row_names_each_of_the_eight_decisions():
    r = row("D-G17-6")
    for k in ("4a", "4b", "4c", "4d", "4e", "4f", "4g", "4h"):
        assert re.search(rf"\b{k}\b", r), k


def _node(script):
    import json
    import subprocess
    out = subprocess.run(["node", "--input-type=module", "-e", script], capture_output=True, text=True, check=True, cwd=str(APP / "frontend"))
    return json.loads(out.stdout)


def test_4a_installer_waits_twenty_minutes_for_deploy_and_thirty_for_compute():
    import importlib.util
    import sys
    sys.path.insert(0, str(APP / "installer"))
    path = APP / "installer" / "inspire_setup.py"
    spec = importlib.util.spec_from_file_location("dg176_setup", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    assert mod._wait_polls(mod.DEPLOY_WAIT_MINUTES) * mod.WAIT_POLL_SECONDS == 20 * 60
    assert mod._wait_polls(mod.COMPUTE_WAIT_MINUTES) * mod.WAIT_POLL_SECONDS == 30 * 60


def test_4b_4c_each_use_case_lists_its_own_infographic_and_no_overall_infographics_row():
    res = _node(
        "import * as m from './src/lib/artifactFiles.js';"
        "const f=(n)=>({name:n,path:'/r/docs_7/'+n});"
        "const files=[f('Acme_use_cases.xlsx'),f('AI3-U7 Cut cost_infograph_en.pdf'),f('AI3-U8 Grow_infograph_en.pdf')];"
        "console.log(JSON.stringify({formats:m.OVERALL_DOC_FORMATS.map(x=>x.id),"
        "overall:m.overallDocsByFormat(files,['AI3-U7','AI3-U8']).flatMap(x=>x.files.map(y=>y.name)),"
        "u7:m.useCaseDocFiles(files,'AI3-U7').map(x=>x.name),u8:m.useCaseDocFiles(files,'AI3-U8').map(x=>x.name)}));"
    )
    assert "infographic" not in " ".join(res["formats"]).lower() and "infograph" not in " ".join(res["formats"]).lower()
    assert not [n for n in res["overall"] if "infograph" in n]
    assert res["u7"] == ["AI3-U7 Cut cost_infograph_en.pdf"]
    assert res["u8"] == ["AI3-U8 Grow_infograph_en.pdf"]

