"""REQ-1560 (High): an agent can read a GitHub CI result (job conclusions) with one script and no typed command."""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2] / "scripts"))
import ci_status  # noqa: E402


def _fake(pages, seen=None):
    def get(url, token):
        if seen is not None:
            seen.append(token)
        status, headers, body = pages(url, token)
        return status, headers, json.dumps(body)
    return get


def _runs(*pairs):
    return {"check_runs": [{"name": n, "status": s, "conclusion": c} for n, s, c in pairs]}


def test_job_conclusions_are_printed_and_a_failed_job_fails_the_result():
    get = _fake(lambda u, t: (200, {}, _runs(("backend", "completed", "success"), ("shell", "completed", "failure"))))
    lines = []
    assert ci_status.main(["--repo", "o/r", "--sha", "abc"], get, lines.append) == 1
    assert lines == ["success backend", "failure shell", "RESULT: FAIL"]


def test_all_green_passes_and_unfinished_or_empty_is_pending_never_pass():
    green = _fake(lambda u, t: (200, {}, _runs(("a", "completed", "success"), ("b", "completed", "skipped"))))
    assert ci_status.main(["--repo", "o/r", "--sha", "abc"], green, lambda s: None) == 0
    running = _fake(lambda u, t: (200, {}, _runs(("a", "completed", "success"), ("b", "in_progress", None))))
    assert ci_status.main(["--repo", "o/r", "--sha", "abc"], running, lambda s: None) == 2
    assert ci_status.main(["--repo", "o/r", "--sha", "abc"], _fake(lambda u, t: (200, {}, _runs())), lambda s: None) == 2


def test_an_invalid_token_is_retried_without_it_so_public_runs_stay_readable(monkeypatch):
    monkeypatch.setenv("GH_TOKEN", "bad")
    seen = []
    get = _fake(lambda u, t: (401, {}, {}) if t else (200, {}, _runs(("a", "completed", "success"))), seen)
    assert ci_status.main(["--repo", "o/r", "--sha", "abc"], get, lambda s: None) == 0
    assert seen == ["bad", None]


def test_an_exhausted_rate_limit_is_reported_as_unreadable_with_the_reset_time():
    get = _fake(lambda u, t: (403, {"X-RateLimit-Remaining": "0", "X-RateLimit-Reset": "1766300000"}, {}))
    lines = []
    assert ci_status.main(["--repo", "o/r", "--sha", "abc"], get, lines.append) == 3
    assert lines[0].startswith("RESULT: UNREADABLE") and "1766300000" in lines[0]


def test_more_than_one_page_of_jobs_is_read():
    def pages(url, token):
        full = [("j%d" % i, "completed", "success") for i in range(100)]
        return (200, {}, _runs(*full)) if url.endswith("&page=1") else (200, {}, _runs(("last", "completed", "failure")))
    jobs = ci_status.fetch_jobs("o/r", "abc", None, _fake(pages))
    assert len(jobs) == 101 and ci_status.verdict(jobs) == "FAIL"
