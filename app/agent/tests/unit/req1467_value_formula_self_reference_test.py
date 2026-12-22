STAKE = "def run_use_case():\n    frame = {'value_at_stake': [1.0]}\n    return {'status': 'written'}\n"


def test_a_formula_that_names_value_at_stake_itself_is_refused_before_the_preview_run(agent_ns):
    check = lambda src: agent_ns["implement_value_formula_problems"]([("cell 3", src)])
    [problem] = check("VALUE_AT_STAKE_FORMULA = '{value_at_stake:money} = {margin:money} x {units:number}'\n" + STAKE)
    assert "names {value_at_stake} itself" in problem and "InspireOutcomeMissing" in problem
    assert check("VALUE_AT_STAKE_FORMULA = '{margin:money} x {units:number}'\n" + STAKE) == []
