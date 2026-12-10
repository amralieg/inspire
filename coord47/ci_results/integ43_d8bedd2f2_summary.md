
echo "# integ43 d8bedd2f2 CI, run 382758935021871 (label c52-integ43), runner state/c52-runner2, --max-parallel 6. Picks: shell, fe_regress(3), q13q14, q15(3), rename(4); q12b (b88) SKIPPED: not READY (b88 still running). Regen run 29688873352756. 104 tasks: SUCCESS 70, FAILED 34, all aarch64."

python3 /tmp/c52_b99_cmp.py

cut -c1-1500

echo

echo "python_13of16 FAILED: v234 redaction 200k chars under a second (timing flake; no ✖ line)"

echo "REAL regression: 7 value-box tests fail 'fill rgba(255,202,198,0.22)' = value tint token of fe_regress fdca3efa6 (REQ-505/524/593 B1/value#9/value#10, REQ-631 req516ReviewRows). Tests still expect red."

echo "Shell NEW 4 + older retargets: expected, q12b retargets absent."

echo

grep -E "^===" /tmp/c52_b99_collect.txt

cut -c1-140
