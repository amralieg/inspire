# statusfix (D-C106-1)
Finding: the settings repo defines no statusLine. The line in use is the managed script ~/.config/llm-cli/hooks/default_cc_statusline.sh, written into settings.json with refreshInterval 2. It already caches its PR lookup (gh, 900-3600 s TTL) but still spawns bash, python3 and git on every refresh (43-82 ms, load 13-15 here).
Fix (claude repo, sha 01033b301b87184b8ac61cfb54980f66690c268a): hooks/statusline_cache.py wraps the managed script and caches its output per sha1(stdin) (TTL floor 300 s, stale hit served at once, one lock-guarded background refresh). install.py now writes statusLine = that wrapper with refreshInterval 60 and --check reports drift on it. Output content and format are unchanged (same bytes as the managed script).
Test: tests/test_statusline_cache.py (9 checks, 9/9; fails before: no wrapper / no STATUS_LINE).
Timing (this worker, load ~15): before, managed script per refresh 0.043-0.082 s, every 2 s; after, warm wrapper 0.010-0.012 s every 60 s, cold miss 0.233 s once per changed input; no gh or network on the warm path.
Refresh rate per session: 30/min before, at most 1/min after; cost per refresh about 4-7x lower, so roughly 100-200x less status-line CPU per session.
Not done: other workers' installs (coordinator re-installs); if llm-cli rewrites statusLine on update, rerun install.py (--check shows the drift).
DONE 01033b301b87184b8ac61cfb54980f66690c268a
