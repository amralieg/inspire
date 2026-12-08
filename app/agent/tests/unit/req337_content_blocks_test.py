"""REQ-337 / REQ-330 (C47-CUJ-B-GAPS-G8): a model reply whose content is a list of blocks (reasoning + text) answers with the text only."""
import json
import os
import sys
from types import SimpleNamespace

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402

FENCED = '```json\n[{"Franchise": 3000014, "Gap": 12.5}]\n```'
ANSWER = "Franchise 3000014 has the largest gap.\n\n" + FENCED + "\n\n- Gaps are dollars"


def complete(content):
    client = SimpleNamespace(call=lambda *a, **k: {"choices": [{"message": {"role": "assistant", "content": content}}], "usage": {}})
    stub = SimpleNamespace(model_clients=lambda ws, who: [(client, "k")], models=lambda c, k: [("gateway", "m")], no_temperature=set(),
                           drop_model=lambda *a: None)
    return shell_agent.Agent.complete(stub, None, "u", SimpleNamespace(tokens=0, model=""), {"messages": []})["content"]


def test_reasoning_and_text_blocks_answer_with_the_text_only():
    blocks = [{"type": "reasoning", "summary": [{"type": "summary_text", "text": "", "signature": "CAQS1gcK"}]}, {"type": "text", "text": ANSWER}]
    got = complete(blocks)
    assert got == ANSWER and "signature" not in got and "reasoning" not in got
    assert json.loads(got.split("```json\n")[1].split("\n```")[0])[0]["Franchise"] == 3000014


def test_a_list_with_only_a_text_block_and_a_plain_string_still_work():
    assert complete([{"type": "text", "text": "East lost the most."}]) == "East lost the most."
    assert complete("East lost the most.") == "East lost the most."
    assert complete(None) in ("", None)
