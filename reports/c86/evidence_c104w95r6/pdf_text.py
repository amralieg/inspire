# usage: python3 -I pdf_text.py <file.pdf> : prints the text layer of each content stream (no PDF library on the workers); look for Year 1..3, Low, Likely, High, Value drivers on the use case page.
import re, sys, zlib
b = open(sys.argv[1], 'rb').read()
for i, m in enumerate(re.finditer(rb'stream\r?\n(.*?)\r?\nendstream', b, re.S)):
    try: d = zlib.decompress(m.group(1))
    except Exception: continue
    t = re.findall(rb'\(((?:[^()\\]|\\.)*)\)\s*Tj|\[(.*?)\]\s*TJ', d)
    s = b''.join((a or b''.join(re.findall(rb'\(((?:[^()\\]|\\.)*)\)', c))) for a, c in t).decode('latin1')
    if s.strip(): print(i, s[:1500]); print('PROJECTION' if 'Likely' in s and 'Year 1' in s else '-')
