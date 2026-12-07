"""c46: the use case's own companion table (result_table + suffix) is no source read, also when a variable holds the name.

The live MVP build of a below-bar use case failed twice: Genie wrote `assignment_table = result_table + "__assign"` then
`spark.table(assignment_table)`, the gate called that a read it cannot see, and no round could ever satisfy it."""
import pytest

SALES = "main.s.sales"

CASES = {
    "companion named through a variable": (True, '''
inspire_read_source("main.s.sales")
assignment_table = result_table + "__assign"
prior = spark.table(assignment_table)
'''),
    "variable also assigned from another name": (False, '''
assignment_table = result_table + "__assign"
assignment_table = other_name
prior = spark.table(assignment_table)
'''),
    "variable of an unrelated name": (False, '''
t = base + "__assign"
prior = spark.table(t)
'''),
}


@pytest.mark.parametrize("label", sorted(CASES))
def test_companion_read_through_a_variable(agent_ns, label):
    allowed, code = CASES[label]
    problems = agent_ns["implement_source_read_problems"]([("cell 2", code)], [SALES])
    assert (problems == []) is allowed, problems
