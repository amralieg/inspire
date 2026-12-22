from _c122b7_support import make_inspire


def test_a_saved_per_prompt_section_still_opens_with_the_must_be_followed_header(agent_ns):
    inst = make_inspire(agent_ns)
    inst.parsed_generation_instructions = {"per_prompt_instructions": {"BASE_USE_CASE_GEN_PROMPT": "### Instructions\n\nonly customers"}}
    out = inst._get_generation_instruction_for_prompt("BASE_USE_CASE_GEN_PROMPT")
    assert out.startswith("### " + agent_ns["USER_INSTRUCTIONS_HEADER"])
    assert "only customers" in out
