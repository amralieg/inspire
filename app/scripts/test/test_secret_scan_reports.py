import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import secret_scan


def _root(tmp_path, monkeypatch, text):
    reports = tmp_path / "reports"
    reports.mkdir()
    (reports / "result.md").write_text(text)
    monkeypatch.setattr(secret_scan, "APP_ROOT", str(tmp_path))


def test_no_path_scans_the_reports_and_walks_folders_and_flags_a_local_path(tmp_path, monkeypatch, capsys):
    _root(tmp_path, monkeypatch, "log at /home/alice/work/run.log\n")
    assert secret_scan.main([]) == 1
    assert "result.md:1: local-path" in capsys.readouterr().out


def test_a_clean_report_passes_the_default_scan(tmp_path, monkeypatch):
    _root(tmp_path, monkeypatch, "repo-relative app/walks/x.tsv only\n")
    assert secret_scan.main([]) == 0
