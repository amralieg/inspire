#!/usr/bin/env bash
# exits 0 when MemAvailable has stayed >= 10 GB for 5 minutes (room for one more sub-session above the 8 GB floor)
ok=0; while [ $ok -lt 20 ]; do a=$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo); if [ "$a" -ge 10 ]; then ok=$((ok+1)); else ok=0; fi; sleep 15; done; echo "mem ok $(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo) GB $(date -u +%H:%MZ)"
