# q485g6: REQ-485 (below-bar card reason, one value call to action, Calculate box not clipped)
Branch scratch/c98_q485g6 from origin/dev 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9. Earlier builders q485s (DONE f062639db) and q485f5 (DONE 74e526f14) found the row already satisfied; re-verified here, not repeated.
REQ-485 PASS 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9 already satisfied on dev: fixes 19faf5906 (display + source), 0535ae7ac (notebook side), 58ff416f9 (Results row); tests d43743ead, 8dfa8772c. Serverless run 995904181603383 on my-adp (serverless_ci.py --suite py, files fx87_below_bar_text_test.py + v220_plain_reasons_test.py, pinned to 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9): 28 passed in 5.56s.
Live UI walk: NOT-WALKABLE here. A below-bar card needs a finished discovery run with a use case that fails the quality bar, which does not fit REQ-1088 (5 min); browser UI proof is q485s (fx87CardValueCta PASS at 1280 and 1440).
No code changed, so no fail-first test added. No App, job or schema created (nothing to delete under D-33).
DONE 628fcac2f1a40720cce71e8acba14ee567ae6566
