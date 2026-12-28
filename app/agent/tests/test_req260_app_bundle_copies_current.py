import os

from _samebytes import first_difference

APP = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FILES = ("inspire_discover.ipynb", "inspire_generate.ipynb", "inspire_lib.py")


def test_the_app_ships_the_current_agent_files_so_its_shell_pins_match():
    for name in FILES:
        with open(os.path.join(APP, "agent", "agent", name), "rb") as a, open(os.path.join(APP, name), "rb") as b:
            diff = first_difference(a.read(), b.read())
            assert not diff, f"app/{name} is stale: run node scripts/bundle-agent-notebook.mjs from app/: {diff}"
