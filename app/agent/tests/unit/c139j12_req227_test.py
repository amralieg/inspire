from customer_jargon_test import internal_hits

RAW = "Genie used Do not write __constraints; retain the price-test plan companion instead of Write the __constraints dashboard companion."


def test_req227_must_fail_a_stub_sanitizer_that_leaves_the_text_alone_is_caught():
    assert internal_hits(RAW) != []


def test_req227_must_keep_the_real_sanitizer_leaves_no_internal_word(agent_ns):
    plain = agent_ns["implement_plain_change_text"](RAW)
    assert internal_hits(plain) == []
    assert "__" not in plain and "companion" not in plain.lower()
    note = agent_ns["implement_genie_change_notes"]({"changes": [{"method_was": "Write the __constraints dashboard companion",
        "method_now": "Do not write __constraints; retain the price-test plan companion", "why": "The customer explicitly requested its removal.", "cause": "other"}]})
    assert note and all(internal_hits(n) == [] and "customer" not in n.lower() for n in note)
