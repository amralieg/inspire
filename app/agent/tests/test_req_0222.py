import importlib.util, pathlib, socket
_p = pathlib.Path(__file__).resolve().parents[2] / "scripts" / "no_network.py"


def _m():
    s = importlib.util.spec_from_file_location("no_network", _p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def test_install_refuses_a_remote_lookup_and_restore_undoes_it():
    m = _m()
    restore = m.install()
    try:
        try:
            socket.getaddrinfo("fake-endpoint.example.invalid", 5432)
            raise AssertionError("lookup was allowed")
        except OSError as e:
            assert "not hermetic" in str(e)
        assert socket.getaddrinfo("localhost", 80)
    finally:
        restore()
    assert m.is_blocked("db.example.com") and not m.is_blocked("127.0.0.1")
