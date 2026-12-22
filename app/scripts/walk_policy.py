#!/usr/bin/env python3


def redispatch_name(name):
    base = name.rstrip("0123456789")
    n = name[len(base):]
    return base + str(int(n or 1) + 1)
