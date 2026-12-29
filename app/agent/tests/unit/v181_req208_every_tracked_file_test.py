import re
import subprocess
from pathlib import Path

APP = Path(__file__).resolve().parents[3]
OLD = re.compile(r"value[\s_-]*at[\s_-]*risk|valueatrisk", re.I)
EXEMPT = re.compile(r"(^|/)(tests?|docs|walks|node_modules|dist)/|(^|/)package-lock\.json$")


def _tracked(root):
    names = subprocess.run(["git", "ls-files", "-z"], cwd=root, capture_output=True, text=True, check=True).stdout.split("\0")
    return [root / n for n in names if n and not EXEMPT.search(n) and (root / n).is_file()]


def test_req208_no_tracked_file_in_any_language_resource_json_demo_or_source_says_value_at_risk(tmp_path=None, root=APP):
    hits = [str(p.relative_to(root)) for p in _tracked(root) if OLD.search(p.read_text(errors="ignore"))]
    assert hits == [], hits


def test_req208_the_check_fails_when_the_old_phrase_is_left_in_a_language_file(tmp_path):
    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    (tmp_path / "labels.json").write_text('{"fr": {"stake": "Value at Risk"}}')
    subprocess.run(["git", "add", "labels.json"], cwd=tmp_path, check=True)
    try:
        test_req208_no_tracked_file_in_any_language_resource_json_demo_or_source_says_value_at_risk(root=tmp_path)
    except AssertionError as e:
        assert "labels.json" in str(e)
    else:
        raise AssertionError("an old phrase left in a language file was not caught")


def test_req208_the_curated_language_pack_has_no_stake_key_in_any_of_its_22_languages():
    import json
    pack = json.loads((APP / "agent" / "agent" / "app_shell" / "translations.json").read_text(encoding="utf-8"))
    frozen = json.loads((APP / "agent" / "tests" / "fixtures" / "translation_frozen_keys.json").read_text(encoding="utf-8"))["keys"]
    assert len(pack) == 22, sorted(pack)
    assert [(lang, k) for lang, words in pack.items() for k in words if re.search(r"stake", k, re.I)] == []
    assert [k for k in frozen if re.search(r"stake", k, re.I)] == []
    assert [(lang, k) for lang, words in pack.items() for k, v in words.items() if re.search(r"value[\s_-]*at[\s_-]*(stake|risk)", str(v), re.I)] == []
