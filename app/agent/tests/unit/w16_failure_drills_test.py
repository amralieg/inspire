"""REQ-806 item 7 (FR-1, FR-2, OB-1): a run that stops (model endpoint down, user cancel, any error) ends failed with a plain message
and a log line that names the stage it stopped in, and the finished work stays."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from v191_steps_close_and_failed_runs_test import _inspire, _start  # noqa: E402


def _stopped_in(ns, message, kind="error"):
    obj = _inspire(ns)
    obj._pipeline_start_step_id = _start(obj, "Pipeline", "Execution")
    done = _start(obj, "Data Preparation", "Filter Business Tables")
    obj._emit_pipeline_status(stage_name="Data Preparation", step_name="Filter Business Tables", sub_step_name="Complete",
                              message="done", status="ended_success")
    left = _start(obj, "Use Cases Generation", "Pass 1 batch 3")
    obj.finalize_atomic_writer(success=False, error_message=message, failure_kind=kind)
    return obj, done, left


def _failure_lines(obj):
    return [msg for level, msg in obj.logger.records if level in ("ERROR", "CRITICAL", "WARNING") and "Use Cases Generation" in msg]


def test_ob1_a_failed_run_logs_the_stage_it_stopped_in(agent_ns):
    # Fail-pre: a failed run closed its open steps silently, so the log never named the stage (only a successful run logged [OPEN-STEPS CLOSED]).
    obj, _done, _left = _stopped_in(agent_ns, "the model endpoint stopped answering")
    lines = _failure_lines(obj)
    assert len(lines) == 1, obj.logger.records
    assert "Pass 1 batch 3" in lines[0] and "the model endpoint stopped answering" in lines[0], lines


def test_fr1_model_down_keeps_finished_work_and_ends_failed_with_the_stage_named(agent_ns):
    obj, done, left = _stopped_in(agent_ns, "the model endpoint stopped answering")
    final = obj.atomic_writer.final()
    assert final[done]["status"] == "ended_success"
    assert final[left]["status"] == "ended_error"
    assert obj.atomic_writer.flushes[-1]["failed"] is True
    assert obj.run_failure == {"message": "the model endpoint stopped answering", "kind": "error"}


def test_fr1_a_model_endpoint_failure_is_a_named_kind(agent_ns):
    kind = agent_ns["inspire_failure_kind"]
    assert kind(agent_ns["NoUsableModelError"]("none")) == "no_model"
    assert kind(RuntimeError("x")) == "error"


def test_fr2_a_cancelled_run_ends_failed_with_the_cancel_text_and_names_its_stage(agent_ns):
    obj, done, left = _stopped_in(agent_ns, agent_ns["INSPIRE_RUN_CANCELLED"])
    final = obj.atomic_writer.final()
    assert final[done]["status"] == "ended_success" and final[left]["status"] == "ended_error"
    assert obj.atomic_writer.flushes[-1]["failed"] is True
    assert "cancel" in obj.run_failure["message"].lower(), obj.run_failure
    assert _failure_lines(obj), obj.logger.records


def test_aud10_an_injected_error_gets_one_ai_fix_attempt_that_is_logged(agent_ns):
    # Fail-pre: a failed run ended with no recovery attempt, so the model was never asked and nothing named an AI fix in the log.
    asked = []

    class _Agent:
        def _call_ai_query(self, prompt, prompt_name, *args, **kwargs):
            asked.append((prompt_name, prompt))
            return "retry the run: the warehouse was briefly unavailable"

    obj = _inspire(agent_ns, agent=_Agent())
    obj.finalize_atomic_writer(success=False, error_message="INJECTED: warehouse unavailable", failure_kind="error")
    obj.finalize_atomic_writer(success=False, error_message="INJECTED: warehouse unavailable", failure_kind="error")
    assert len(asked) == 1 and "INJECTED: warehouse unavailable" in asked[0][1], asked
    fix_lines = [msg for _level, msg in obj.logger.records if "[AI FIX]" in msg]
    assert len(fix_lines) == 1 and "retry the run" in fix_lines[0], obj.logger.records
    assert obj.run_failure["ai_fix"] == "retry the run: the warehouse was briefly unavailable"


def test_aud10_a_cancelled_run_gets_no_ai_fix_attempt(agent_ns):
    asked = []

    class _Agent:
        def _call_ai_query(self, *args, **kwargs):
            asked.append(args)
            return "x"

    obj = _inspire(agent_ns, agent=_Agent())
    obj.finalize_atomic_writer(success=False, error_message=agent_ns["INSPIRE_RUN_CANCELLED"], failure_kind="cancelled")
    assert not asked
