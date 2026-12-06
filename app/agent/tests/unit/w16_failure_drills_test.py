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
