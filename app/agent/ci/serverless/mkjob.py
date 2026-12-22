import json
import sys
from pathlib import Path

ENV_PATH = Path(__file__).with_name("env.json")


def build_job(notebook_path, run_name, workdir, env_path=ENV_PATH):
    env = json.loads(Path(env_path).read_text())
    return {
        "run_name": run_name,
        "tasks": [{
            "task_key": "main",
            "notebook_task": {"notebook_path": notebook_path, "base_parameters": {"workdir": workdir}},
            "environment_key": env["environment_key"],
            "timeout_seconds": 7200,
        }],
        "environments": [env],
    }


if __name__ == "__main__":
    print(json.dumps(build_job(*sys.argv[1:4])))
