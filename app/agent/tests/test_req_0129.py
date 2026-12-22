import ast, pathlib
_src = (pathlib.Path(__file__).resolve().parents[1] / "agent" / "inspire_lib.py").read_text()


def _fn():
    nodes = [n for n in ast.parse(_src).body if isinstance(n, ast.FunctionDef) and n.name in ("data_filter_label_line", "_data_filter_label_text")]
    ns = {}
    exec(compile(ast.Module(nodes, []), "inspire_lib", "exec"), ns)
    return ns["data_filter_label_line"]


def test_fired_line_states_the_first_pass_rate():
    line = _fn()({"affected": 17, "carried": 0, "reasked": 17, "fallback": 0, "kept_user_named": 0}, "Tokyo Tidbits")
    assert line.endswith("; first pass carried 0% of 17")
    line = _fn()({"affected": 4, "carried": 1, "carried_final": 4, "reasked": 3, "fallback": 0, "renamed_by_length": 0, "kept_user_named": 0}, "X")
    assert line.endswith("; first pass carried 25% of 4")
