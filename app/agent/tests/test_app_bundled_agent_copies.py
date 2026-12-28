import pathlib

import pytest

from _samebytes import first_difference

APP = pathlib.Path(__file__).resolve().parents[2]


@pytest.mark.parametrize("name", ["inspire_discover.ipynb", "inspire_generate.ipynb", "inspire_lib.py"])
def test_the_app_ships_the_exact_agent_file_so_its_asset_pins_match_the_shell(name):
    diff = first_difference((APP / name).read_bytes(), (APP / "agent" / "agent" / name).read_bytes())
    assert not diff, "run node app/scripts/bundle-agent-notebook.mjs: " + diff


@pytest.mark.timeout(20)
def test_ci_red_28_a_stale_multi_megabyte_copy_fails_fast_and_names_the_line():
    good = b"".join(b"line %d of the shipped lib\n" % i for i in range(200000))
    stale = good.replace(b"line 123456 of", b"line 123456 0f")
    assert first_difference(good, good) == ""
    diff = first_difference(stale, good)
    assert diff.startswith("first difference at line 123457: ") and "0f" in diff
    assert "vs 10 bytes" in first_difference(good, good[:10])
