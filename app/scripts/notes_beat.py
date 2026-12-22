import datetime

INTERVAL = datetime.timedelta(minutes=30)


def due(last_beat, now):
    return last_beat is None or now - last_beat >= INTERVAL


def append_beat(path, text, last_beat, now):
    if not due(last_beat, now):
        return False
    with open(path, "a") as f:
        f.write(f"{now.strftime('%Y-%m-%dT%H:%MZ')} {text}\n")
    return True
