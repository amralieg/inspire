import json, sys

OPUS_CAP_PER_H = 8.0


def opus_over_cap(opus_per_h, cap=OPUS_CAP_PER_H):
    return opus_per_h > cap
