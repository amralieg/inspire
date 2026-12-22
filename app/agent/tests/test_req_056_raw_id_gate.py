import importlib.util
import pathlib

def load(name):
    p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / (name + ".py")
    s = importlib.util.spec_from_file_location(name, p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


g = load("raw_id_gate")


def test_req_056_raw_record_id_in_a_sentence_is_flagged():
    assert g.raw_id_hits("`Top record ${row.id} looks risky`")
    assert g.raw_id_hits("`${recordId} is the best match here`")


def test_req_056_labels_and_urls_pass():
    assert g.raw_id_hits("`Top record ${row.label} looks risky`") == []
    assert g.raw_id_hits("`/api/x?use_case_id=${encodeURIComponent(row.id)}&kind=a`") == []
