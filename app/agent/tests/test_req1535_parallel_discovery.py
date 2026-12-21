"""REQ-1535: independent per-domain and per-use-case discovery calls run together (no serial loop, no sleep throttle).

Each test gives a fake model call that holds its slot for a moment and counts how many calls are in flight at once; a serial loop
reads a peak of 1."""
import contextlib
import json
import logging
import threading
import time
import types

from _c122b7_support import Gauge, make_inspire

COLS = [("main", "s", f"t{i}", f"col_{i}", "string", "") for i in range(4)]


def _use_cases(domains):
    return [{"No": f"U{i}", "Business Domain": f"Domain{i}", "Subdomain": f"Sub{i}{k}"} for i in range(domains) for k in range(2)]


def test_placeholder_domain_names_are_asked_together(agent_ns):
    gauge, lock, seen = Gauge(hold=0.1), threading.Lock(), []

    def call(prompt, prompt_name, display_name, **kw):
        gauge.enter()
        try:
            with lock:
                seen.append(display_name)
            return "Revenue" if display_name.endswith("Domain0") else "Customers" if display_name.endswith("Domain1") else f"Word{len(seen)}"
        finally:
            gauge.leave()
    inst = make_inspire(agent_ns, ai_agent=types.SimpleNamespace(_call_ai_query=call))
    inst._protected_domains = lambda: set()
    inst._get_generation_instruction_for_prompt = lambda name: ""
    ucs = _use_cases(4)
    agent_ns["DatabricksInspire"]._rename_placeholder_domains_from_subdomains(inst, ucs)
    assert gauge.calls == 4, f"one naming call per placeholder domain, got {gauge.calls}"
    assert gauge.peak > 1, f"the naming calls ran one after another (peak in flight {gauge.peak})"


def _match_instance(ns, gauge, batches=4):
    class Model:
        def run_worker(self, step_name, worker_prompt_path, prompt_vars, response_schema, **kw):
            if step_name.startswith("MatchBreakdown"):
                return json.dumps({"pieces": [{"piece_no": 1, "requirement": "r1"}]})
            gauge.enter()
            try:
                table = prompt_vars["schema_markdown"].splitlines()[0][4:]
                return json.dumps({"pieces": [{"piece_no": 1, "confidence": 90,
                                               "evidence": [{"table": table, "columns": ["col_" + table[-1]], "why": "w"}]}]})
            finally:
                gauge.leave()
    inst = make_inspire(ns, ai_agent=Model())
    inst.logger = logging.getLogger("req1535")
    inst._match_narrow_tables = lambda number, common, columns: [f"main.s.t{i}" for i in range(batches)]
    inst._match_batches = lambda columns, longest: [(f"### main.s.t{i}\n", {f"main.s.t{i}": [f"col_{i}"]}) for i in range(batches)]
    return inst


def test_match_pieces_batches_are_asked_together_and_merged_in_order(agent_ns):
    gauge = Gauge(hold=0.1)
    inst = _match_instance(agent_ns, gauge)
    report = inst._match_one(1, "uc", "desc", COLS, "")
    assert gauge.calls == 4 and gauge.peak > 1, f"peak in flight {gauge.peak}"
    assert report["pieces"], "the merged report lost the piece answers"


class WriteGuard:
    """A stand-in for the one __inspire_match Delta table: two writes at once is the DELETE/INSERT conflict, so it raises."""

    def __init__(self):
        self.lock, self.busy, self.rows, self.overlaps = threading.Lock(), 0, [], 0

    def __call__(self, report):
        with self.lock:
            self.busy += 1
            if self.busy > 1:
                self.overlaps += 1
        time.sleep(0.03)
        with self.lock:
            self.busy -= 1
            self.rows.append(report["input_no"])
        if self.overlaps:
            raise RuntimeError("ConcurrentAppendException: two writes to __inspire_match overlapped")


class Step:
    def finish(self, *a, **k):
        pass


def _typed_instance(ns, gauge, guard, failing=()):
    inst = make_inspire(ns, ai_agent=object())
    inst.logger = logging.getLogger("req1535")
    inst._match_read = lambda table, cols: [{"input_no": i, "name": f"n{i}", "description": "d", "event_at": 1} for i in range(1, 5)]
    inst._start_run_plan = lambda: False
    inst._match_scan = lambda: COLS
    inst._get_generation_instruction_for_prompt = lambda name: ""
    inst.parsed_generation_instructions = {}

    def one(number, name, description, columns, instructions):
        gauge.enter()
        gauge.leave()
        if number in failing:
            raise ValueError("model answer unusable")
        return {"input_no": number, "name": name, "verdict": "full", "confidence": 100, "pieces": [], "inspire_match_score": 10}
    inst._match_one = one
    inst._pipeline_step = lambda *a, **k: contextlib.nullcontext(Step())
    inst._match_summary = lambda report: {"status": "matched"}
    inst._match_write = guard
    return inst


def test_typed_match_inputs_are_matched_together_and_written_one_at_a_time(agent_ns):
    gauge, guard = Gauge(hold=0.1), WriteGuard()
    inst = _typed_instance(agent_ns, gauge, guard)
    agent_ns["DatabricksInspire"]._run_match_phase_one(inst)
    assert gauge.peak > 1, f"the typed use cases were matched one after another (peak in flight {gauge.peak})"
    assert guard.overlaps == 0, "two __inspire_match writes ran at the same time"
    assert guard.rows == [1, 2, 3, 4], f"rows are written in input order, got {guard.rows}"
    assert inst._match_matched == 4


def test_one_failed_input_writes_its_error_report_and_the_others_still_land(agent_ns):
    gauge, guard = Gauge(hold=0.05), WriteGuard()
    inst = _typed_instance(agent_ns, gauge, guard, failing=(2,))
    written = {}
    inst._match_write = lambda report: (guard(report), written.__setitem__(report["input_no"], report))
    agent_ns["DatabricksInspire"]._run_match_phase_one(inst)
    assert sorted(written) == [1, 2, 3, 4]
    assert written[2]["verdict"] == "none" and "unusable" in written[2]["error"]
    assert all(written[n]["verdict"] == "full" for n in (1, 3, 4))


def test_planned_match_cards_are_written_one_at_a_time_in_card_order(agent_ns):
    gauge, guard = Gauge(hold=0.1), WriteGuard()
    inst = _typed_instance(agent_ns, gauge, guard)
    cards = [{"ref": i, "No": f"C{i}", "Name": f"n{i}", "status": agent_ns["INSPIRE_ASSIGNED"], "usecase": "d"} for i in range(1, 5)]
    inst.run_plan = {"user_use_cases": ["x"], "plan_id": "p"}
    inst.ai_agent = object()
    inst._match_run_user_use_cases = lambda *a, **k: cards
    inst._number_by_domain = lambda cs: cs
    inst._tracking_replace_session = lambda cs: None
    agent_ns["DatabricksInspire"]._run_match_phase_one(inst)
    assert gauge.peak > 1, f"the planned use cases were matched one after another (peak in flight {gauge.peak})"
    assert guard.overlaps == 0 and guard.rows == [1, 2, 3, 4], (guard.overlaps, guard.rows)
    assert all(c["inspire_match_score"] == 10 for c in cards)
