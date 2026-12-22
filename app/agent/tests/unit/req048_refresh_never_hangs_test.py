import threading

import pytest

from v130_genie_run_controls_test import _controls


@pytest.fixture
def runtime(agent_ns):
    ns, _call = _controls(agent_ns)
    ns["INSPIRE_USE_CASE_GRACE_SECONDS"] = 0.2
    return ns


class DeafSession:
    def interruptAll(self):
        pass


def test_a_use_case_that_ignores_the_interrupt_still_stops_with_a_plain_reason(runtime):
    release = threading.Event()
    caught = []

    def run():
        try:
            runtime["inspire_run_use_case"](lambda: release.wait(30), DeafSession(), seconds=0.2)
        except BaseException as error:
            caught.append(error)

    caller = threading.Thread(target=run, daemon=True)
    caller.start()
    caller.join(5)
    hung = caller.is_alive()
    release.set()
    assert not hung, "a scheduled refresh whose step ignores the interrupt hangs until the job timeout"
    assert type(caught[0]).__name__ == "InspireRunStop"
    assert str(caught[0]).startswith("stopped without writing: the run went over")


def test_a_use_case_error_still_reaches_the_caller_unchanged(runtime):
    def boom():
        raise ValueError("bad widget")
    with pytest.raises(ValueError, match="bad widget"):
        runtime["inspire_run_use_case"](boom, DeafSession(), seconds=5)
