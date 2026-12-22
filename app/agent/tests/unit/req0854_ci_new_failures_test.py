import importlib.util
import pathlib

P = pathlib.Path(__file__).resolve().parents[3] / "scripts" / "ci_new_failures.py"
spec = importlib.util.spec_from_file_location("cnf", P)
cnf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cnf)


def test_a_failure_outside_the_baseline_blocks_the_merge(tmp_path, capsys):
    f, b = tmp_path / "f", tmp_path / "b"
    f.write_text("t_known\nt_new\n")
    b.write_text("# known red\nt_known\n")
    assert cnf.main([str(f), str(b)]) == 1
    assert capsys.readouterr().out.splitlines()[:2] == ["new=1", "t_new"]


def test_only_baseline_failures_pass_with_new_zero(tmp_path, capsys):
    f, b = tmp_path / "f", tmp_path / "b"
    f.write_text("t_known\n")
    b.write_text("t_known\nt_other\n")
    assert cnf.main([str(f), str(b)]) == 0
    assert capsys.readouterr().out.startswith("new=0")
    assert cnf.main([str(f)]) == 2
