import importlib.util
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FILES = "https://files.pythonhosted.org/packages/ab/cd/ef/pkg-1.0-py3-none-any.whl"


def _build(monkeypatch, mirror=None):
    if mirror:
        monkeypatch.setenv("INSPIRE_ASSETS_PYPI", mirror)
    else:
        monkeypatch.delenv("INSPIRE_ASSETS_PYPI", raising=False)
    spec = importlib.util.spec_from_file_location("inspire_assets_build_1336", os.path.join(ROOT, "release", "build_assets.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_a_mirror_serves_the_wheel_file_not_pythonhosted(monkeypatch):
    build = _build(monkeypatch, "https://mirror.example/api/pypi/repo")
    assert build.wheel_download_url(FILES) == "https://mirror.example/api/pypi/repo/packages/ab/cd/ef/pkg-1.0-py3-none-any.whl"


def test_without_a_mirror_the_published_wheel_url_is_kept(monkeypatch):
    build = _build(monkeypatch)
    assert build.wheel_download_url(FILES) == FILES


def test_a_url_already_on_another_host_is_kept(monkeypatch):
    build = _build(monkeypatch, "https://mirror.example")
    own = "https://mirror.example/packages/x/pkg.whl"
    assert build.wheel_download_url(own) == own


def test_add_python_downloads_through_the_mirror(monkeypatch):
    build = _build(monkeypatch, "https://mirror.example")
    asked = []
    entry = {"filename": "pkg-1.0-py3-none-any.whl", "url": FILES, "digests": {"sha256": "0" * 64}}
    monkeypatch.setattr(build, "wheel_for", lambda *a: (entry, "any", "any"))
    monkeypatch.setattr(build, "fetch", lambda url, accept="", sha="": asked.append(url) or (_ for _ in ()).throw(SystemExit("stop")))
    pins = {"INSPIRE_ASSET_WHEELS": {"pkg": "1.0"}, "inspire_asset_file": lambda *a: "f"}
    try:
        build.add_python(type("B", (), {"entries": []})(), pins, "3.12", ["x86_64"], ["pkg"])
    except SystemExit:
        pass
    assert asked == ["https://mirror.example/packages/ab/cd/ef/pkg-1.0-py3-none-any.whl"]
