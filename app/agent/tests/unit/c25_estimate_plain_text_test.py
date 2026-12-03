"""C25 (RC7-B-12): use-case text the agent stores for business readers is plain: no [ESTIMATE: ...] tags, no backticks."""
from v120_artifacts_support import make_inspire

TAGGED = "Cut churn [ESTIMATE: depends on `totalPrice`, `order_count`] each year [BASELINE: current churn rate] with [TARGET: 5%]."
BANNED = ("[", "]", "`")


def _context():
    return {"tree": {"source": "customer"}, "catalog": {"kpis": {}}, "priority_hits": {}, "sponsor_picks": {}}


def _strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for item in value.values():
            yield from _strings(item)
    elif isinstance(value, (list, tuple)):
        for item in value:
            yield from _strings(item)


def _plain(value):
    return all(not any(mark in text for mark in BANNED) and "ESTIMATE" not in text for text in _strings(value))


def test_a_model_alignment_answer_with_tags_is_stored_plain(agent_ns):
    obj = make_inspire(agent_ns)
    uc = {"No": "U1"}
    record = {"alignments": [], "priorities": [], "strategic_alignment": 1.0, "kpis": [], "sponsor_id": None,
              "key_results": [{"statement": "Reach [TARGET: 5%] on `churn_rate`", "kpi": "Churn"}],
              "measures": ["[ESTIMATE: depends on `orders.totalPrice`]"],
              "financial": ["Saves money [ESTIMATE: depends on `totalPrice`]"],
              "non_financial": ["Better service [ASSUMPTION: `nps` is tracked]"]}
    obj._apply_alignment_record(uc, record, _context())
    for field in ("Expected Key Results", "Measures of Success", "Financial Benefits", "Non-Financial Benefits"):
        assert _plain(uc[field]), (field, uc[field])
    assert "depends on orders.totalPrice" in repr(uc["Measures of Success"])


def test_the_fallback_alignment_stored_for_a_use_case_is_plain(agent_ns):
    obj = make_inspire(agent_ns)
    uc = {"No": "U1", "Primary Table": "main.sales.orders"}
    record = obj._fallback_alignment(uc, "model unavailable")
    obj._apply_alignment_record(uc, record, _context())
    for field in ("Measures of Success", "Financial Benefits", "Non-Financial Benefits"):
        assert _plain(uc[field]), (field, uc[field])
    assert _plain(uc["KPIs"][0]["name"]), uc["KPIs"][0]["name"]


def test_the_final_text_pass_makes_statement_solution_and_business_value_plain(agent_ns):
    obj = make_inspire(agent_ns)
    ucs = [{"No": "U1", "Statement": "Find `risky_orders` [ASSUMPTION: daily load]", "Solution": "Score `orders`",
            "Business Value": TAGGED, "value_estimate_text": "Value [ESTIMATE: depends on `price`]"}]
    obj._plain_use_case_text(ucs)
    value = ucs[0]["Business Value"]
    assert value == "Cut churn (estimate: depends on totalPrice, order_count) each year the current value (current churn rate) with 5%."
    for field in ("Statement", "Solution", "Business Value", "value_estimate_text"):
        assert _plain(ucs[0][field]), (field, ucs[0][field])


def test_no_prompt_asks_the_model_to_write_an_estimate_tag(agent_ns):
    templates = agent_ns["PROMPT_TEMPLATES"]
    asking = [key for key, text in templates.items() if "[ESTIMATE" in str(text).upper()]
    assert asking == [], asking


# RC11K5-K05-01, RC11K-K05-01, RC11J-W3-01: a column the run read is never printed as its raw id, in any spelling the model used.
def test_stored_prose_names_the_runs_own_columns_in_business_words(agent_ns):
    obj = make_inspire(agent_ns)
    obj.discovery_evidence = {"profiles": {"main.s.sales_transactions": {"columns": {"totalPrice": {}, "franchiseID": {}, "unit_price": {}, "dateTime": {}, "status": {}}}}}
    ucs = [{"No": "U1", "Statement": "Raise totalprice per franchiseid; compare unitprice, UnitPrice and total totalPrice by dateTime.",
            "Solution": "Sum TOTALPRICE where status is open."}]
    obj._plain_use_case_text(ucs)
    assert ucs[0]["Statement"] == "Raise total price per franchise id; compare unit price, unit price and total price by date time."
    assert ucs[0]["Solution"] == "Sum total price where status is open."


# RC11KF-K05-01: the value stage adds text after the final pass; it too names columns in words and never splices "(not measured yet)" before a "%".
def test_value_stage_text_is_plain_words_and_has_no_percent_after_the_unmeasured_target(agent_ns):
    obj = make_inspire(agent_ns)
    obj.discovery_evidence = {"profiles": {"main.s.sales": {"columns": {"totalPrice": {}, "unitPrice": {}, "franchiseID": {}}}}}
    uc = {"No": "U1", "Expected Key Results": [{"source": "proposed", "statement": "Cut [TARGET]% of period-over-period totalprice variances by franchiseid"}]}
    agent_ns["inspire_fill_key_result_targets"](uc, {"uplift_low": 0.01, "uplift_high": 0.03, "status": "not measured yet"})
    obj._plain_use_case_text([uc])
    text = uc["Expected Key Results"][0]["statement"]
    assert "(not measured yet)%" not in text and ")% " not in text, text
    assert "totalprice" not in text and "franchiseid" not in text, text


# RC11KF3-E2E-01: the drawer Strategy section shows Strategy Alignment evidence; it names columns in words too.
def test_strategy_alignment_evidence_is_plain_words(agent_ns):
    obj = make_inspire(agent_ns)
    obj.discovery_evidence = {"profiles": {"main.s.reviews": {"columns": {"email_address": {}, "franchiseID": {}, "city": {}}}}}
    ucs = [{"No": "U1", "Strategy Alignment": [{"id": "G1", "path": "Grow", "evidence": "Uses `email_address`, `franchiseid` and `city` to match."}]}]
    obj._plain_use_case_text(ucs)
    assert ucs[0]["Strategy Alignment"][0]["evidence"] == "Uses email address, franchise id and city to match."
