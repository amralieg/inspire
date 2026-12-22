import pytest


@pytest.mark.parametrize("text", ["5", "0", "1e3", b"4"])
def test_a_count_written_as_text_is_refused_never_read_as_a_number(fresh_ns, text):
    with pytest.raises(ValueError, match="takes a finite count of 0 or more"):
        fresh_ns["inspire_record_denominator"]("naive_error", text)
    assert "naive_error" not in fresh_ns["INSPIRE_DENOMINATORS"]


def test_numbers_are_still_kept(fresh_ns):
    assert fresh_ns["inspire_record_denominator"]("naive_error", 4) == 4
    assert fresh_ns["INSPIRE_DENOMINATORS"]["naive_error"] == 4.0
