"""REQ-592 pins beyond c40_prompt_cache_test: volatile data in the tail can never add a breakpoint, an empty
prefix sends no breakpoint, and the cached block is byte-identical whatever the tail holds."""


def test_marker_inside_volatile_tail_never_adds_a_breakpoint(agent_ns):
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    prefix, tail = agent_ns["split_cacheable_prompt"](f"STABLE{marker}row {marker} data {marker} end")
    assert prefix == "STABLE" and marker not in tail
    blocks = agent_ns["cacheable_chat_messages"](f"STABLE{marker}row {marker} data")[-1]["content"]
    assert sum("cache_control" in b for b in blocks) == 1
    assert all(marker not in b["text"] for b in blocks)


def test_empty_prefix_sends_no_breakpoint(agent_ns):
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    blocks = agent_ns["cacheable_chat_messages"](f"{marker}only tail")[-1]["content"]
    assert blocks == [{"type": "text", "text": "only tail"}]


def test_cached_block_is_identical_for_different_tails(agent_ns):
    marker = agent_ns["PROMPT_CACHE_BREAK"]
    a = agent_ns["cacheable_chat_messages"](f"STABLE{marker}tail one")[-1]["content"][0]
    b = agent_ns["cacheable_chat_messages"](f"STABLE{marker}tail {marker} two")[-1]["content"][0]
    assert a == b and a["cache_control"] == {"type": "ephemeral"}
