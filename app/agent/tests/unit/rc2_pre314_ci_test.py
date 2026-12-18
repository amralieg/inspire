"""CI must provision the interpreter required by the fail-closed Serverless guard."""
from pathlib import Path

import yaml


def test_python_shards_provision_the_pre314_runtime_before_the_primary_runtime():
    workflow = Path(__file__).resolve().parents[4] / ".github" / "workflows" / "ci.yml"
    job = yaml.safe_load(workflow.read_text())["jobs"]["python-unit"]
    steps = job["steps"]
    compatible = [step for step in steps if step.get("uses") == "actions/setup-python@v5"
                  and str(step.get("with", {}).get("python-version")) == "3.13"]
    assert len(compatible) == 1, "the fail-closed Turn guard needs an explicitly installed Python 3.13"
    compat = compatible[0]
    primary = next(step for step in steps if step.get("uses") == "actions/setup-python@v5"
                   and step.get("with", {}).get("python-version") == "${{ env.PYTHON_VERSION }}")
    assert steps.index(compat) < steps.index(primary), "the main tests must still run on the primary interpreter"
    shard = next(step for step in steps if step.get("name") == "run shard")
    expected = "${{ steps." + compat["id"] + ".outputs.python-path }}"
    assert shard["env"]["INSPIRE_PRE_314_PYTHON"] == expected


def test_browser_suite_is_split_so_no_shard_hits_the_job_timeout():
    """REQ-277: with 4 shards, browser shard 1/4 ran past its 30 minute job timeout on dev and
    every branch (cancelled mid-suite), so the release gate could never go green."""
    workflow = Path(__file__).resolve().parents[4] / ".github" / "workflows" / "ci.yml"
    job = yaml.safe_load(workflow.read_text())["jobs"]["frontend"]
    shards = job["strategy"]["matrix"]["shard"]
    run = next(step["run"] for step in job["steps"] if "test/ui/" in str(step.get("run", "")))
    assert shards == list(range(1, len(shards) + 1))
    assert f"--test-shard=${{{{ matrix.shard }}}}/{len(shards)} " in run, "every test file must land in a shard"
    assert job["name"].endswith(f"/{len(shards)}")
    assert len(shards) >= 6, "4 shards left shard 1 over the 30 minute job timeout"
    assert job["timeout-minutes"] == 30
