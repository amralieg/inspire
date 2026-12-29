import pathlib

import pytest

APP = pathlib.Path(__file__).resolve().parents[2]


@pytest.mark.parametrize("name", ["inspire_discover.ipynb", "inspire_generate.ipynb", "inspire_lib.py"])
def test_the_app_ships_the_exact_agent_file_so_its_asset_pins_match_the_shell(name):
    assert (APP / name).read_bytes() == (APP / "agent" / "agent" / name).read_bytes(), "run node app/scripts/bundle-agent-notebook.mjs"


def test_ci_red_28_a_stale_multi_megabyte_copy_is_explained_by_its_first_differing_line(pytestconfig):
    good = b"".join(b"line %d of the shipped lib\n" % i for i in range(200000))
    stale = good.replace(b"line 123456 of", b"line 123456 0f")
    lines = pytestconfig.hook.pytest_assertrepr_compare(config=pytestconfig, op="==", left=stale, right=good)[0]
    assert lines[0] == "bytes of %d and %d differ" % (len(stale), len(good))
    assert lines[1].startswith("first difference at line 123457: ") and "0f" in lines[1]
    assert pytestconfig.hook.pytest_assertrepr_compare(config=pytestconfig, op="==", left="a", right="b")[0] != lines
