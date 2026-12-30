"""REQ-059 row guard: a planted internal term in a customer sink is caught by the notebook scan; the real notebook is clean."""
from customer_jargon_test import _code_cells, customer_form, customer_strings, internal_hits


def _planted_hits(source):
    return [(t, internal_hits(customer_form(t))) for _, t in customer_strings(source) if internal_hits(customer_form(t))]


def test_planted_internal_terms_in_customer_sinks_are_caught():
    bad_status = 'def run(self):\n    self.emit_step("Filter Business Tables batch 1 depth0 attempt1")\n'
    bad_error = 'def run(self):\n    raise ValueError("go/inspire is working on FILTER_BUSINESS_TABLES_PROMPT")\n'
    bad_label = 'def status_line(name):\n    return "Saved into __inspire_session today"\n'
    assert _planted_hits(bad_status) and _planted_hits(bad_error) and _planted_hits(bad_label)


def test_plain_copy_and_log_only_text_are_kept():
    plain = 'def run(self):\n    self.emit_step("Filtering business tables")\n'
    logged = 'def run(self):\n    self.logger.info("batch 1 depth0 attempt1 started")\n'
    assert _planted_hits(plain) == [] and _planted_hits(logged) == []


def test_the_real_notebook_has_no_internal_term_in_customer_copy():
    seen = sum(len(customer_strings(source)) for source, _ in _code_cells())
    assert seen > 0
    assert [(i, t) for source, i in _code_cells() for _, t in customer_strings(source) if internal_hits(customer_form(t))] == []
