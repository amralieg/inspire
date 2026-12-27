import pathlib

import pytest

APP = pathlib.Path(__file__).resolve().parents[2]


@pytest.mark.parametrize("name", ["inspire_discover.ipynb", "inspire_generate.ipynb", "inspire_lib.py"])
def test_the_app_ships_the_exact_agent_file_so_its_asset_pins_match_the_shell(name):
    assert (APP / name).read_bytes() == (APP / "agent" / "agent" / name).read_bytes(), "run node app/scripts/bundle-agent-notebook.mjs"
