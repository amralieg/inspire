"""REQ-080 (c47 pin): the 10M-record scale work (capped counts) is on the base: a list over millions of rows counts at most cap + 1 rows
and says "more", never a count of the whole table."""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SERVER = os.path.join(ROOT, "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_sql


def test_req080_the_count_reads_at_most_cap_plus_one_rows():
    cap = shell_sql.CAPS["count_cap"]
    sql = shell_sql.capped_count("f")
    assert sql == f"SELECT COUNT(*) AS total FROM (SELECT 1 FROM f LIMIT {cap + 1}) AS z"
    assert "OFFSET" not in sql


def test_req080_ten_million_matches_answer_with_the_cap_and_more():
    cap = shell_sql.CAPS["count_cap"]
    assert shell_sql.counted_total({"total": cap + 1}) == (cap, True), "the capped read found more than the cap"
    assert shell_sql.counted_total({"total": 10_000_000}) == (cap, True)
    assert shell_sql.counted_total({"total": 41}) == (41, False), "a small table counts exactly"
    assert shell_sql.counted_total(None) == (0, False)
