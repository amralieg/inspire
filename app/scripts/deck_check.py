#!/usr/bin/env python3
import argparse
import os
import re
import sys
import zipfile

MAX_SLIDES = 20
MAX_BYTES = 20 * 1024 * 1024
SLIDE = re.compile(r"^ppt/slides/slide(\d+)\.xml$")


def slide_texts(z):
    slides = sorted((int(m.group(1)), n) for n in z.namelist() for m in [SLIDE.match(n)] if m)
    return [" ".join(re.findall(r"<a:t>([^<]*)</a:t>", z.read(n).decode("utf8", "replace"))).lower() for _, n in slides]


def problems(path):
    out = []
    if not zipfile.is_zipfile(path):
        return ["not a pptx file"]
    size = os.path.getsize(path)
    if size >= MAX_BYTES:
        out.append("deck is %.1f MB, the limit is 20 MB" % (size / 1048576))
    with zipfile.ZipFile(path) as z:
        texts = slide_texts(z)
        if len(texts) > MAX_SLIDES:
            out.append("deck has %d slides, the limit is %d" % (len(texts), MAX_SLIDES))
        if not any("value" in t and "saved" in t for t in texts):
            out.append("no slide shows the value saved")
        if not any(n.lower().endswith(".gif") for n in z.namelist()):
            out.append("no walkthrough GIF in the deck")
        if not any("pdf" in t or "infographic" in t for t in texts):
            out.append("no slide links to the generated PDF or infographic")
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("pptx")
    found = problems(ap.parse_args(argv).pptx)
    for line in found:
        print("DECK: " + line)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
