import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
RECORDED = '```json\n[{"Name":"Rank Tokyo Tidbits Customers by Future Value","Ref":"0"}]\n```\n'
GOOD = 'Here you go:\n```json\n[{"Ref":"0","Name":"Forecast Tokyo Tidbits Order Volume"}]\n```'
MISSES = [{"No": "1", "Name": "Rank Customers by Future Value and Tier"}]


def test_req187_a_run_with_no_flagged_records_has_no_stability_to_fail(agent_ns):
    assert agent_ns["inspire_topk_stability"]([], [], 0) is None


def test_req318_req337_the_re_ask_answer_is_parsed_and_a_rule_miss_is_not_a_format_failure(agent_ns):
    names, reason = agent_ns["_reask_answer_names"](GOOD, MISSES, "Tokyo Tidbits")
    assert names == ["Forecast Tokyo Tidbits Order Volume"] and reason == ""
    names, reason = agent_ns["_reask_answer_names"](RECORDED, MISSES, "Tokyo Tidbits")
    assert names is None and agent_ns["REASK_NOT_A_LIST"] not in reason and "JSON list" in reason
    assert agent_ns["_reask_answer_names"]("not a list at all", MISSES, "Tokyo Tidbits")[1] == agent_ns["REASK_NOT_A_LIST"]
    assert "JSON_ARRAY_RESPONSE_SCHEMA" in open(os.path.join(ROOT, "inspire_lib.py"), encoding="utf-8").read().split("def reask_data_filter_names")[1].split("def _without_label")[0]


def test_req1566_a_failed_request_closes_with_one_terminal_row(agent_ns):
    recorder, rows = agent_ns["AILogRecorder"](), []
    recorder.attach(5, rows.append)
    request = {"request_id": "r1", "attempts": 2, "prompt": "DOMAIN_FINDER_PROMPT"}
    recorder.record({"ailogs_id": "a", "request_id": "r1", "attempt": 1, "status": "failed"})
    recorder.record({"ailogs_id": "b", "request_id": "r1", "attempt": 2, "status": "timedout"})
    assert not recorder.self_check()["checks"]["every_request_terminates"]
    recorder.record_exhausted(request, "the prompt", RuntimeError("stream broke"))
    assert recorder.self_check()["checks"]["every_request_terminates"]


def test_req249_a_python_object_dump_is_caught_by_the_write_guard_pattern(agent_ns):
    assert re.search(agent_ns["INSPIRE_PYTHON_REPR"], "<bound method Series.prod of inspire_group 0 1\nName: 165, dtype: object>")
    assert not re.search(agent_ns["INSPIRE_PYTHON_REPR"], "Average order value rose 12% over the last 30 days.")


def test_req1480_no_job_environment_names_a_package_dependency():
    for path in ("backend/lib/inspireJobParams.js", "agent/release/build_assets.py", "agent/release/build_assets_serverless.py"):
        text = open(os.path.join(ROOT, path), encoding="utf-8").read()
        assert "environment_version" in text
        assert not re.search(r"""["']dependencies["']\s*:""", text), path
    lib = open(os.path.join(ROOT, "inspire_lib.py"), encoding="utf-8").read()
    assert not re.search(r"^\s*%pip |pip install", lib, re.M)


def test_req243_a_short_label_goes_in_the_name_and_a_long_one_in_the_subtitle(agent_ns):
    assert agent_ns["label_in_name_allowed"]("Tokyo Tidbits") and not agent_ns["label_in_name_allowed"]("Tokyo Tidbits Northern Region")


def test_req459_no_app_source_reads_billing_or_serves_the_dbu_route():
    scanned = 0
    for folder in ("backend", "frontend/src", "installer"):
        for base, dirs, files in os.walk(os.path.join(ROOT, folder)):
            dirs[:] = [d for d in dirs if d not in ("node_modules", "test", "tests", "dist")]
            for name in files:
                if name.endswith((".js", ".mjs", ".jsx", ".py")):
                    scanned += 1
                    text = open(os.path.join(base, name), encoding="utf-8", errors="ignore").read()
                    assert not re.search(r"system\.billing|usecase-dbus", text, re.I), os.path.join(base, name)
    assert scanned > 50


def test_req1480_job_envs_name_no_dependencies_and_the_generator_refuses_a_run_time_install(monkeypatch, capsys):
    import sys
    sys.path.insert(0, os.path.join(ROOT, "agent", "agent"))
    import gen_notebooks
    for path in ("backend/lib/inspireJobParams.js", "agent/release/build_assets.py", "agent/release/build_assets_serverless.py"):
        assert not re.search(r"""["']dependencies["']\s*:""", open(os.path.join(ROOT, path), encoding="utf-8").read()), path
    real = gen_notebooks.expected()
    planted = json.loads(real[gen_notebooks.FULL_NOTEBOOK])
    planted["cells"][gen_notebooks.CELL]["source"] = planted["cells"][gen_notebooks.CELL]["source"] + ["\n%pip install foo\n"]
    monkeypatch.setattr(gen_notebooks, "expected", lambda: {**real, gen_notebooks.FULL_NOTEBOOK: json.dumps(planted)})
    assert gen_notebooks.main(["check"]) == 1
    assert "installs packages at run time" in capsys.readouterr().out


def test_req1566_a_stream_failure_leaves_one_terminal_row_so_non_success_never_exceeds_requests(agent_ns):
    recorder, rows = agent_ns["AILogRecorder"](), []
    recorder.attach(6, rows.append)
    for index in range(3):
        recorder.record_exhausted({"request_id": f"q{index}", "attempts": 0, "prompt": "P"}, "text", RuntimeError("x"))
    report = recorder.self_check()
    assert report["checks"]["every_request_terminates"]
    assert report["requests"] == 3 and report["non_success"] <= report["requests"]
