def test_a_one_word_name_is_reasked_and_the_longer_answer_is_applied(agent_ns):
    use_cases = [{"No": "1", "Name": "Churn"}, {"No": "2", "Name": "Predict Customer Churn"}]
    asked = []

    def reask(misses):
        asked.append([uc["No"] for uc in misses])
        return ["Predict Customer Churn Risk" for _ in misses]

    stats = agent_ns["ensure_name_lengths"](use_cases, reask=reask)
    assert asked == [["1"]]
    assert use_cases[0]["Name"] == "Predict Customer Churn Risk"
    assert use_cases[1]["Name"] == "Predict Customer Churn"
    assert stats["reasked"] == 1


def test_a_one_word_name_the_person_typed_is_kept(agent_ns):
    use_cases = [{"No": "1", "Name": "Churn", "user_use_case_name": "Churn"}]
    stats = agent_ns["ensure_name_lengths"](use_cases, reask=lambda misses: ["Predict Customer Churn Risk"])
    assert use_cases[0]["Name"] == "Churn"
    assert stats["kept_user_named"] == 1
