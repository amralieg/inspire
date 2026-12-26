import datetime

BEAT_EVERY_MIN = 30


def beat_due(last_beat, now):
    return (now - last_beat) >= datetime.timedelta(minutes=BEAT_EVERY_MIN)


def non_admin_403(status, is_admin, log):
    if status == 403 and not is_admin:
        log.append("non-admin 403 recorded")
        return True
    return False
