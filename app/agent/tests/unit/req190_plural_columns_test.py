import shell_agent


def scope(*names):
    return frozenset(shell_agent.identifier_words(names)), frozenset({"main.retail.sales"})


def test_a_plural_in_ies_of_a_scoped_column_is_in_scope():
    scoped, tables = scope("product_category", "TotalPrice")
    assert shell_agent.topic_by_rule("Which 5 categories had the highest total price?", set(), False, scoped, tables) == "RELATED"


def test_a_plural_in_es_of_a_scoped_column_is_in_scope():
    scoped, tables = scope("branch", "TotalPrice")
    assert shell_agent.topic_by_rule("Which branches had the highest total price?", set(), False, scoped, tables) == "RELATED"


def test_a_question_the_scoped_data_cannot_answer_is_not_ruled_in():
    scoped, tables = scope("branch", "TotalPrice")
    assert shell_agent.topic_by_rule("What is the weather in Paris?", set(), False, scoped, tables) != "RELATED"
