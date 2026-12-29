import re

BYPASS = re.compile(r"\bgit\b[^|;&\n]*?(?:-c\s+core\.hooksPath(?:=|\s)|--config-env[= ]core\.hooksPath|--no-verify\b|\bconfig\b[^|;&\n]*core\.hooksPath)")


def hook_bypasses(commands):
    return [f"REQ-1586 command {i}: git hook bypass: {c}" for i, c in enumerate(commands) if BYPASS.search(c)]
