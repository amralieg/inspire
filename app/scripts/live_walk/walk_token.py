# REQ-515: the walk token is an OAuth client-credentials token that lasts about an hour; a lifecycle walk runs longer
# (run 981628627585828: build polls and the uninstall got 401 after the first hour). TokenFile keeps the token in a
# 0600 file that a thread re-mints before it expires; walks read it through WALK_TOKEN_FILE (walklib currentToken).
import os, threading

REFRESH_S = 1800


def split_scope(extra):
    extra = list(extra)
    if "--walk-scope" not in extra:
        return "inspire_walk", extra
    i = extra.index("--walk-scope")
    return extra[i + 1], extra[:i] + extra[i + 2:]


class TokenFile:
    def __init__(self, mint, path, every=REFRESH_S):
        self.mint, self.path, self.every = mint, path, every
        self.tokens = []  # every token written, so the log scrubber can hide all of them
        self._stop = threading.Event()
        self.refresh()

    def refresh(self):
        tok = self.mint()
        self.tokens.append(tok)
        if not self.path:
            return tok
        tmp = self.path + ".tmp"
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as fh:
            fh.write(tok)
        os.replace(tmp, self.path)
        return tok

    def start(self):
        def loop():
            while not self._stop.wait(self.every):
                try:
                    self.refresh()
                except Exception:
                    pass  # keep the last good token; the next tick tries again
        threading.Thread(target=loop, daemon=True).start()

    def stop(self):
        self._stop.set()
