"""REQ-260: the sentences a person reads about unreadable or missing tables carry no GRANT statement and no raw error code. The exact
statements travel as the Permission Required entry instead. The checker runs on the real functions and on planted stubs."""
import re

RAW = re.compile(r"\bGRANT\s+\w|TABLE_OR_VIEW_NOT_FOUND|PERMISSION_DENIED|INSUFFICIENT_PERMISSIONS|SQLSTATE")
MISSING = [{"table": "main.s.b", "reason": "no read access"}, {"table": "main.s.a", "reason": "not found"}]


def person_texts(ns):
    return [
        ns["implement_missing_tables_message"](MISSING, "runner@example.com"),
        ns["inspire_unreadable_text"](["main.s.b"], "runner@example.com"),
        ns["implement_lakebase_schema_denied"]("main.synced", "builder@example.com"),
    ]


def clean(ns):
    texts = person_texts(ns)
    return all(t.strip() and not RAW.search(t) for t in texts)


# Planted stubs: each puts raw SQL or an error code into the person-facing sentence (the REQ-260 symptom).
PLANTED_GRANT = {
    "implement_missing_tables_message": lambda m, who="", label="": "the preview cannot run: run GRANT SELECT ON TABLE `main`.`s`.`b` TO `x`",
    "inspire_unreadable_text": lambda t, who, label="", **k: "unreadable",
    "implement_lakebase_schema_denied": lambda s, b="": "denied",
}
PLANTED_CODE = dict(PLANTED_GRANT, implement_missing_tables_message=lambda m, who="", label="": "[TABLE_OR_VIEW_NOT_FOUND] main.s.a cannot be found")


def test_planted_grant_in_prose_is_caught():
    assert clean(PLANTED_GRANT) is False


def test_planted_raw_error_code_in_prose_is_caught():
    assert clean(PLANTED_CODE) is False


def test_real_person_texts_have_no_grant_and_no_error_code(agent_ns):
    assert clean(agent_ns) is True
    assert agent_ns["implement_missing_tables_permission"](MISSING[:1], "runner@example.com")["statements"], "the statements still travel as the entry"
