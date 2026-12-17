"""REQ-1454 / REQ-1396: the Genie SQL nesting rule keeps the round 36 count_if sentence whole and names the boolean-sum
failure after it as its own sentence."""
ROUND_36 = ("Count the rows that meet a condition with `F.count_if(condition)`, which gives 0 when none do, never "
            "`F.sum(condition.cast('int'))` or `F.sum(F.when(condition, 1))`, which give NULL when the condition is NULL on "
            "every row of a group, and wrap any other sum whose answer over no value is 0 in `F.coalesce(..., F.lit(0))`.")
SUM_BOOL = ("`F.sum(condition)` on its own stops with DATATYPE_MISMATCH.UNEXPECTED_INPUT_TYPE, because Spark cannot sum a "
            "True/False column.")


def test_sum_bool_clause_follows_the_round_36_sentence_as_its_own_sentence(agent_ns):
    rule = agent_ns["GENIE_SQL_NESTING_RULE"]
    assert ROUND_36 + " " + SUM_BOOL in rule, "the SUM-BOOL clause must follow the unbroken round 36 sentence"
    assert rule.count("F.sum(condition)") == 1
