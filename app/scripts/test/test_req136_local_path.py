import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("secret_scan", pathlib.Path(__file__).resolve().parents[1] / "secret_scan.py")
scan = importlib.util.module_from_spec(spec)
spec.loader.exec_module(scan)


def rules(text):
    return [rule for _, rule in scan.scan_text(text)]


def test_a_fixture_path_holding_a_person_name_is_flagged():
    assert "local-path" in rules("cwd = '/home/jane.doe/work/repo'")
    assert "local-path" in rules("cwd = '/Users/jdoe/Documents/x'")
    assert "local-path" in rules("cwd = 'C:\\Users\\jdoe\\x'")


def test_neutral_placeholder_paths_pass():
    assert rules("cwd = '/home/user/work'") == []
    assert rules("cwd = '/Users/me/work'") == []
    assert rules("cwd = '/home/runner/work'") == []
    assert rules("root = '/Workspace/Users/me@example.com/x'") == []
