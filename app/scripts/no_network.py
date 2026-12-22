import socket

LOOPBACK = {"localhost", "127.0.0.1", "::1", ""}


def is_blocked(host):
    return str(host) not in LOOPBACK and not str(host).startswith("127.")


def install(sock=socket):
    real_resolve, real_connect = sock.getaddrinfo, sock.socket.connect

    def resolve(host, *a, **k):
        if is_blocked(host):
            raise OSError(f"test is not hermetic: DNS lookup of {host}")
        return real_resolve(host, *a, **k)

    def connect(self, address):
        host = address[0] if isinstance(address, tuple) else address
        if self.family != getattr(sock, "AF_UNIX", None) and is_blocked(host):
            raise OSError(f"test is not hermetic: connect to {host}")
        return real_connect(self, address)

    sock.getaddrinfo, sock.socket.connect = resolve, connect

    def restore():
        sock.getaddrinfo, sock.socket.connect = real_resolve, real_connect
    return restore
