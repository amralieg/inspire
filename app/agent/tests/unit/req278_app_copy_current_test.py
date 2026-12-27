import os

APP = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))


def test_the_app_copies_of_the_agent_files_are_the_agent_files():
    for name in ("inspire_discover.ipynb", "inspire_generate.ipynb", "inspire_lib.py"):
        with open(os.path.join(APP, "agent", "agent", name), "rb") as a, open(os.path.join(APP, name), "rb") as b:
            assert a.read() == b.read(), f"app/{name} is stale: run node app/scripts/bundle-agent-notebook.mjs"
