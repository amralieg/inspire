"""REQ-222: the Lakebase check test is hermetic. The guard that blocks sockets and DNS must catch a planted network call, and the real check must run under it."""
import socket

import pytest

from v146_lakebase_build_test import ENV, LAKEBASE_ENDPOINT, _app_shell, _checked  # noqa: F401


def block_network(monkeypatch):
    def refuse(*a, **k):
        raise AssertionError("network attempted")
    monkeypatch.setattr(socket.socket, "connect", refuse)
    monkeypatch.setattr(socket, "getaddrinfo", refuse)


def test_planted_dns_lookup_is_caught_by_the_guard(monkeypatch):
    block_network(monkeypatch)
    with pytest.raises(AssertionError, match="network attempted"):
        socket.getaddrinfo("fake-endpoint.invalid", 5432)


def test_real_lakebase_check_runs_with_the_network_blocked(agent_ns, tmp_path, monkeypatch):
    block_network(monkeypatch)
    shell_yaml = _app_shell(agent_ns, tmp_path)[0]["files"]["app.yaml"]
    problems, seen = _checked(agent_ns, tmp_path, shell_yaml, dict(ENV, LAKEBASE_ENDPOINT=LAKEBASE_ENDPOINT, EXTRA="build-only"))
    assert problems and seen == {}
