import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import install_readiness  # noqa: E402


def test_missing_file_or_hash_blocks_and_complete_release_is_ready():
    files = {n: {"sha256": "a"} for n in install_readiness.REQUIRED}
    assert install_readiness.blockers({"tag": "v1", "files": files}) == []
    broken = dict(files, manifest={})
    del broken["installer"]
    assert install_readiness.blockers({"tag": "v1", "files": broken}) == ["installer missing", "manifest has no sha256"]
