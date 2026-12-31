import os
import subprocess
import sys

AGENT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def test_the_generated_notebooks_are_current_with_the_library_and_its_pinned_assets():
    done = subprocess.run([sys.executable, os.path.join("agent", "gen_notebooks.py"), "check"], cwd=AGENT, capture_output=True, text=True)
    assert done.returncode == 0, done.stdout + done.stderr


def test_the_agent_namespace_loads_with_the_repo_assets_pins():
    import _agentload
    assert _agentload.fresh_agent_namespace()["inspire_notebook_asset"]("app_shell")
