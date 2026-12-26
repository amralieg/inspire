import pathlib
import sys


ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "live_walk"))

from owned_cleanup import created_app_guard


def test_explicit_cleanup_deletes_a_scratch_app_left_by_an_earlier_run(tmp_path):
    apps = {"inspire-c81-walkf608"}
    deleted = []

    with created_app_guard(
        "inspire-c81-walkf608",
        apps.__contains__,
        lambda name: (deleted.append(name), apps.remove(name)),
        str(tmp_path / "owned.txt"),
        keep_on_success=False,
        delete_existing=True,
        log=lambda message: None,
    ):
        pass

    assert deleted == ["inspire-c81-walkf608"]
    assert not apps
