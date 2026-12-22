import json
import sys
from pathlib import Path

CI = Path(__file__).resolve().parents[1] / "ci" / "serverless"
sys.path.insert(0, str(CI))

import mkjob


def _job():
    return mkjob.build_job("/nb/suite_runner", "run", "/wd")


def test_environments_entry_equals_env_json():
    assert _job()["environments"] == [json.loads((CI / "env.json").read_text())]


def test_client_version_is_4():
    assert _job()["environments"][0]["spec"]["environment_version"] == "4"


def test_no_psycopg_binary_extra():
    deps = _job()["environments"][0]["spec"]["dependencies"]
    assert "psycopg[binary]" not in deps
    assert not any(d.startswith("psycopg[binary]") for d in deps)


def test_no_personal_paths_or_emails():
    for f in CI.iterdir():
        if f.is_file():
            t = f.read_text()
            assert "/Users/" not in t and "@databricks.com" not in t, f.name
