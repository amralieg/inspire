# c104w80c1r7 (REQ-427, REQ-432, REQ-433, REQ-434), continuation of c104w80c1r6
No app code changed: 0 lines added or removed in src and tests. Earlier builders' work is on this branch (r1..r6 history in reports/c86/c104w80c1r6_result.md).
Run 628532638527672 (walk434) was already read by r6: SUCCESS, both viewports PASS. The WAITING step was therefore already done; r7 re-verified D-33 state only.
REQ-427 PASS 1440x900 and 1280x800 (run 696503475317067 on my-aws, App inspire-c98-c104w80c1 build v1.6.2-rc.9, [data-use-case-assets] with 4 Yes/No cells in the opened reader).
REQ-432 PASS 1440x900 and 1280x800 (run 605737452654864).
REQ-433 PASS-as-superseded (removed by Amr under REQ-523).
REQ-434 PASS 1440x900 and 1280x800 (run 628532638527672, [data-value-disclaimer] present in the Calculate dialog; 0 console errors, 0 bad responses).
D-33 re-verified this session on my-aws: apps get inspire-c98-c104w80c1 -> does not exist; schemas get amr_ali_cat.c98_c104w80c1_src -> does not exist. No jobs, alerts, dashboards or Genie spaces were created. Workspace result folders c98c104w80c1r1..r5 kept as screenshot evidence (not deleted).
DONE cdc183ca3
