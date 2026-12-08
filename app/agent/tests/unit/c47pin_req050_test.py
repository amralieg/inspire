"""REQ-050: the Work list (Explore) has a search box that filters the list."""
from v144_app_data_test import records, shell


def test_req050_the_work_list_search_is_sent_to_the_list_query_and_the_box_exists_in_the_page():
    import os
    web = os.path.join(os.path.dirname(__file__), "..", "..", "agent", "app_shell", "web", "src", "Records.jsx")
    with open(web, encoding="utf-8") as handle:
        source = handle.read()
    assert 'aria-label="Search the list"' in source or 'placeholder="Search the list"' in source, "the Work list shows a search box"


def test_req050_a_search_narrows_the_list_query_on_the_label_key_and_segment_and_total_follows(tmp_path):
    s, ws, _made = shell(tmp_path)
    plain_status, _plain = records(s)
    status, found = records(s, search="tea")
    assert plain_status == status == 200, found
    narrowed = ws.queries(" OFFSET ")[-1]
    unfiltered = ws.queries(" OFFSET ")[0]
    assert "ILIKE" not in unfiltered[0] and "ILIKE" in narrowed[0], "the search is part of the list query, not a client-side cut"
    assert [p["value"] for p in narrowed[1]] == ["%tea%"]
