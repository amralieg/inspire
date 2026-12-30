import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
AGENT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(AGENT, "agent", "app_shell"))
sys.path.insert(0, os.path.join(AGENT, "agent"))

import embed  # noqa: E402


def _real():
    """The repo's expected payload: built from web/dist when it exists, else the committed shell (a python shard has no web build; the check under test only compares payloads)."""
    return embed.payload() if os.path.isfile(os.path.join(embed.DIST, "index.html")) else embed.embedded()


def _check(monkeypatch, capsys, stale_files=None):
    """Run `embed.py check` against the real repo, with the built shell (a CSS or other embedded source edit not regenerated) faked as stale."""
    real = _real()
    monkeypatch.setattr(embed, "payload", lambda *a, **k: real)
    if stale_files is not None:
        monkeypatch.setattr(embed, "embedded", lambda *a, **k: {"files": {**real["files"], **stale_files}, "web_source": real["web_source"], **{k2: v for k2, v in real.items() if k2 not in ("files", "web_source")}})
    code = embed.main(["check"])
    return code, capsys.readouterr().err


def test_a_stale_embed_fails_the_check_and_the_message_names_the_exact_regen_command(monkeypatch, capsys):
    real = _real()
    name = next(n for n in real["files"] if n.endswith(".css") or n.startswith("static/"))
    code, err = _check(monkeypatch, capsys, {name: "stale"})
    assert code == 1 and f"{name} differs" in err
    assert "embed.py write" in err and "gen_notebooks.py write" in err and "bundle-agent-notebook.mjs" in err


def test_the_embed_check_also_fails_when_a_generated_notebook_is_stale(monkeypatch, capsys):
    import gen_notebooks
    monkeypatch.setattr(gen_notebooks, "main", lambda argv: 1)
    code, err = _check(monkeypatch, capsys)
    assert code == 1 and "generated notebook is stale" in err


def test_the_committed_tree_passes_the_embed_check_so_no_notebook_pin_has_drifted(monkeypatch, capsys):
    code, err = _check(monkeypatch, capsys)
    assert code == 0, err


def test_the_committed_shell_carries_every_server_module_exactly_as_its_source_so_a_built_app_is_never_older_than_dev():
    """REQ-1151: needs no web build, so the python shards run it; the web-built check above compares the shell with itself there."""
    embedded = embed.embedded()["files"]
    stale = [n for n in embed.SERVER_FILES if embedded.get(n) != open(os.path.join(embed.SERVER, n), encoding="utf-8").read()]
    assert stale == [], f"the committed app_shell.b64 is older than app_shell/server for {stale}: run embed.py write"


def test_the_embed_check_without_a_web_build_ignores_stale_static_files_but_still_catches_a_stale_shell_source(monkeypatch, capsys, tmp_path):
    real = embed.embedded()
    static = next(n for n in real["files"] if n.startswith("static/"))
    source = next(n for n in real["files"] if not n.startswith("static/"))
    monkeypatch.setattr(embed, "DIST", str(tmp_path))
    monkeypatch.setattr(embed, "embedded", lambda *a, **k: {**real, "files": {**real["files"], static: "stale"}})
    code = embed.main(["check"])
    assert code == 0, capsys.readouterr().err
    monkeypatch.setattr(embed, "embedded", lambda *a, **k: {**real, "files": {**real["files"], source: "stale"}})
    assert embed.main(["check"]) == 1 and f"{source} differs" in capsys.readouterr().err
