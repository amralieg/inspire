import socket

import pytest

from v146_lakebase_build_test import _checked, _app_shell


def _block_network(monkeypatch):
    def refuse(*a, **k):
        raise AssertionError("network attempted")
    monkeypatch.setattr(socket.socket, "connect", refuse)
    monkeypatch.setattr(socket, "getaddrinfo", refuse)
    monkeypatch.setattr(socket, "create_connection", refuse)


def test_req222_must_fail_a_check_that_reaches_the_network_is_caught(monkeypatch):
    _block_network(monkeypatch)
    for reach in (lambda: socket.getaddrinfo("lakebase.invalid", 5432), lambda: socket.create_connection(("lakebase.invalid", 5432))):
        with pytest.raises(AssertionError, match="network attempted"):
            reach()


def test_req222_must_keep_the_real_endpoint_check_finishes_with_no_connect_or_dns(agent_ns, tmp_path, monkeypatch):
    _block_network(monkeypatch)
    shell_yaml = _app_shell(agent_ns, tmp_path)[0]["files"]["app.yaml"]
    problems, seen = _checked(agent_ns, tmp_path, shell_yaml)
    assert problems == ["the App has no Lakebase database to read: LAKEBASE_ENDPOINT is not set, so add its postgres resource"]
    assert seen == {}
