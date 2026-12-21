# Expected values for the c135h5 walks (fill the SQL results once a working Discover session exists)
Session id S = the finished Discover session; database amr_ali_cat_02._inspire; fixture schema c133k2_fx (customers, orders); profile my-aws.
- REQ-1389: n = SELECT count(*) FROM amr_ali_cat_02._inspire.<usecases table> WHERE session_id = S. Expect the list shows n rows; cold load (navigation to first use-case checkbox) <= 3000 ms at 1440x900 and 1280x800; value dialog opens; console errors 0; 4xx/5xx 0. Shots R01_list_*, R03_value_*.
- REQ-1431: Generate on use case uc0 starts exactly 1 job: the 2nd press returns the same launch_id, no 409, job id unchanged after 75 s. Run per viewport on different use cases (uc0 desktop, uc1 laptop).
- REQ-1253: double click on "All Good, Build it Now" -> exactly 1 /implement/submit 2xx answer, one build row; different row per viewport (nth 2, nth 3).
- REQ-1202: onboarding 3 questions one at a time, tour <= 5 stops, Settings holds the same 3 choices; needs a generated App URL.
Precondition: SELECT count(*) of use cases for S >= 4 (else the 1253/1431 walks collide on a row, the failure of runs 646514922389970/927173851606765).
