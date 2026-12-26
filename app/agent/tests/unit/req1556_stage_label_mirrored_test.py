import os

AGENT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def _read(*parts):
    with open(os.path.join(*parts), "rb") as handle:
        return handle.read()


def test_req_1556_the_app_and_agent_copies_of_the_library_are_byte_identical_and_use_one_stage_label():
    app_copy = _read(AGENT, "..", "inspire_lib.py")
    agent_copy = _read(AGENT, "agent", "inspire_lib.py")
    assert app_copy == agent_copy
    assert b'stage="Use Cases Generation"' in agent_copy
    assert b'stage_name="Use Cases Generation"' in agent_copy
    assert b'"Use Case Generation"' not in agent_copy
