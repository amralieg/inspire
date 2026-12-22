import pytest

from g591_stream_use_cases_test import _build, _reply, _reply_for


def cards_before_stream_end(obj):
    _reply_for(obj)
    kinds = [e[0] for e in obj.events]
    end = kinds.index("stream_end") if "stream_end" in kinds else len(kinds)
    assert kinds[:end].count("card") == 5, "every use case is shown before the stream ends"


def test_req591_must_keep_each_discovered_use_case_is_emitted_while_the_reply_streams(agent_ns):
    cards_before_stream_end(_build(agent_ns, _reply(5)))


def test_req591_must_fail_a_planted_stream_that_drops_its_chunks_is_caught(agent_ns):
    obj = _build(agent_ns, _reply(5))

    def silent(step_name, worker_prompt_path, prompt_vars, temperature_override=None, on_chunk=None):
        obj.events.append(("stream_end", None))
        return obj.ai_agent.stream_text

    obj.ai_agent.stream_worker = silent
    with pytest.raises(AssertionError):
        cards_before_stream_end(obj)
