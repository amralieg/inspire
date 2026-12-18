# a1170rb result (REQ-1170)
a1170rb-rebase PASS q1170r11 rebased onto origin/scratch/c103_merge2 (16 commits); conflicts in journey.mjs and walkpick.test.mjs resolved keeping both sides (REQ-669 expansions + REQ-1170 expandSchemaName; the REQ-669 loop now uses expandSchemaName too); rebased tip 160409484
a1170rb-merge-tree PASS git merge-tree --write-tree origin/scratch/c103_merge2 HEAD: no conflict
a1170rb-walkpick PASS node --test scripts/live_walk/test/walkpick.test.mjs: 15 pass, 0 fail
a1170rb-noCompanyNames PASS 11 pass, 0 fail; notebook cmp ok; bundle-agent-notebook leaves no diff
DONE 160409484
