"""REQ-264 round 4: a segment card table must show only columns its dataset selects, not just read the companion table.

The App fit check (part_table_problems) checked that a card table shows segment_id, label, size and value and that its dataset reads the
companion table. It did not check that the dataset returns those columns, so a dataset that reads the companion but omits or renames a
card column passed the check and failed when the App ran. Each fail-pre test fails on the code before this change.
"""
import copy

from rc2_fix_segment_companion_test import _shell_sql


def _cards_page(agent_ns):
    payload = agent_ns["implement_app_shell_payload"](agent_ns["inspire_notebook_asset"]("app_shell"))
    return copy.deepcopy(payload["examples"]["segment_explorer"])


def _set_cards_sql(page, sql):
    for dataset in page["datasets"]:
        if dataset["name"] == "segments":
            dataset["sql"] = sql
    return page


def test_a_card_dataset_that_omits_a_card_column_is_refused(agent_ns, tmp_path):
    """Fail-pre: the dataset reads the companion but does not select value, which the card shows. Post-fix: the check names value."""
    shell_sql = _shell_sql(agent_ns, tmp_path)
    page = _set_cards_sql(_cards_page(agent_ns), "SELECT s.segment_id, s.label, s.size FROM main.sales.customer_segments_out__segments AS s")
    problems = shell_sql.part_table_problems(page, "segment_cards")
    assert any("does not select" in p and "value" in p for p in problems), problems


def test_a_card_dataset_that_renames_a_card_column_is_refused(agent_ns, tmp_path):
    """Fail-pre: label is selected under another name, so the card's label column is empty. Post-fix: label is named."""
    shell_sql = _shell_sql(agent_ns, tmp_path)
    page = _set_cards_sql(_cards_page(agent_ns),
                          "SELECT s.segment_id, s.label AS segment_label, s.size, s.value FROM main.sales.customer_segments_out__segments AS s")
    problems = shell_sql.part_table_problems(page, "segment_cards")
    assert any("does not select" in p and "label" in p for p in problems), problems


def test_the_shipped_card_dataset_that_selects_every_card_column_passes(agent_ns, tmp_path):
    """Must-keep: the example's own cards dataset selects every card column, with the treatment column computed by CASE."""
    shell_sql = _shell_sql(agent_ns, tmp_path)
    page = _cards_page(agent_ns)
    assert not [p for p in shell_sql.part_table_problems(page, "segment_cards") if "does not select" in p]


def test_a_card_dataset_with_a_star_is_not_refused_because_its_columns_cannot_be_read(agent_ns, tmp_path):
    """Must-exclude: a star select list is unreadable, so the check does not guess a missing column from it."""
    shell_sql = _shell_sql(agent_ns, tmp_path)
    page = _set_cards_sql(_cards_page(agent_ns), "SELECT s.*, 1 AS suggested_treatment FROM main.sales.customer_segments_out__segments AS s")
    assert not [p for p in shell_sql.part_table_problems(page, "segment_cards") if "does not select" in p]


# C82-MVP-GENIEFIT: the fit check reads a companion table however Genie quoted its name.
def _cards_with(agent_ns, tmp_path, sql_for):
    shell_sql = _shell_sql(agent_ns, tmp_path)
    page = _cards_page(agent_ns)
    companion = shell_sql.shell_facts.companion(page["result_table"], "__segments")
    return shell_sql.part_table_problems(_set_cards_sql(page, sql_for(companion)), "segment_cards"), companion


def _wrongly_unread(problems):
    return [p for p in problems if "point its dataset at that table" in p]


def test_a_card_dataset_that_quotes_the_companion_another_way_still_reads_it(agent_ns, tmp_path):
    """Fail-pre: each form names the companion, but reads_table saw only the plain and part-by-part forms, so the page was refused."""
    forms = [lambda c: "SELECT s.segment_id, s.label, s.size, s.value FROM `" + c + "` AS s",
             lambda c: "SELECT s.segment_id, s.label, s.size, s.value FROM `" + ".".join(c.split(".")[:2]) + "`." + c.split(".")[2] + " s",
             lambda c: "SELECT s.segment_id, s.label, s.size, s.value FROM " + " . ".join(c.split(".")) + " s",
             lambda c: "SELECT s.segment_id, s.label, s.size, s.value FROM /* cards */ " + c + " s",
             lambda c: "SELECT s.segment_id, s.label, s.size, s.value FROM IDENTIFIER('" + c + "') s"]
    for form in forms:
        problems, companion = _cards_with(agent_ns, tmp_path, form)
        assert not _wrongly_unread(problems), (companion, problems)


def test_a_card_dataset_that_reads_another_table_is_still_refused(agent_ns, tmp_path):
    """Must-keep: a longer name, another table root, or a name only inside a string or comment is not the companion."""
    for form in (lambda c: f"SELECT s.segment_id, s.label, s.size, s.value FROM {c}_v2 s",
                 lambda c: f"SELECT s.segment_id, s.label, s.size, s.value FROM x.{c} s",
                 lambda c: f"SELECT s.segment_id, s.label, s.size, s.value FROM other.sch.tbl s -- FROM {c}",
                 lambda c: f"SELECT '`{c}`' AS segment_id, 1 AS label, 1 AS size, 1 AS value FROM other.sch.tbl"):
        problems, companion = _cards_with(agent_ns, tmp_path, form)
        assert _wrongly_unread(problems), (companion, problems)
