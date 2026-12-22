import datetime


def missing_from_asks(items, asks_text):
    return [i for i in items if i.lower() not in asks_text.lower()]
