import re

LINE = re.compile(r"^RC ETA: \d{2}:\d{2}Z / features open \d+/\d+ / Critical \d+ / High \d+ / basis: \S.*$")


def check(texts):
    return [f"entry {n}: missing or malformed RC ETA line" for n, t in enumerate(texts)
            if not any(LINE.match(x.strip()) for x in t.splitlines())]
