REQ-1122 GONE served n/a built n/a app inspire-c98-h1122 profile my-uae sha 484920d7a
REQ-250 GONE served n/a built n/a app unnamed-scratch profile my-gcp sha f3d5c064c
REQ-418 GONE served n/a built n/a app unnamed-scratch profile my-aws sha 357905845
REQ-439 GONE served n/a built n/a app inspire-c98-q439 profile my-uae sha 92c9a45ed
REQ-572 GONE served n/a built n/a app inspire-c98-q572sr3s profile my-aws sha 4b8715de2
REQ-574 GONE served n/a built n/a app inspire-c98-q574 profile my-aws sha 7f39d5885
REQ-589 GONE served n/a built n/a app inspire-c98-g589 profile my-gcp sha 8233d896f
REQ-592 GONE served n/a built n/a app inspire-c98-c104w48 profile my-gcp sha 01c6a9641
REQ-609 GONE served n/a built n/a app inspire-c98-g609r1 profile my-uae sha d28e84d1d
REQ-629 GONE served n/a built n/a app inspire-c98-g629r1 profile my-uae sha c6938ebdc
REQ-630 GONE served n/a built n/a app inspire-c98-c104w55 profile my-gcp sha 9394f51c9
REQ-773 GONE served n/a built n/a app inspire-c98-q594af5c1 profile my-uae sha f0ef49f00
REQ-784 GONE served n/a built n/a app unnamed-scratch profile my-aws sha 141f853b7
REQ-582 GONE served n/a built n/a app unnamed-scratch profile my-uae sha v1.6.2-rc.9
Evidence: `databricks apps get <app>` returns 'does not exist or is deleted' for every named App; apps list on my-uae/my-gcp/my-aws shows no App whose name or metadata matches any row's build SHA or v1.6.2-rc.9. Rows with 'unnamed-scratch' never named their App in the brief or result files, so no App could be identified. No hash comparison was possible; no build was made. Not worked on: rebuilding the SHAs (no served hash to compare), REQ-582 rc.9 to dev SHA mapping. Created nothing, so no D-33 cleanup owed.
DONE 821579a96
