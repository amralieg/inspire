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


def test_the_embed_check_fails_when_a_notebook_is_within_100kb_of_the_size_cap(monkeypatch, capsys, tmp_path):
    big = tmp_path / "big.ipynb"
    big.write_bytes(b"x" * (embed.NOTEBOOK_BYTES_CAP - embed.NOTEBOOK_BUDGET_MARGIN))
    small = tmp_path / "small.ipynb"
    small.write_bytes(b"x" * 1000)
    assert embed.budget_problems((str(small),)) == []
    assert "lazy asset" in embed.budget_problems((str(big),))[0]
    monkeypatch.setattr(embed, "BUNDLED_NOTEBOOKS", (str(big),))
    code, err = _check(monkeypatch, capsys)
    assert code == 1 and "big.ipynb" in err
