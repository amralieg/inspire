# gDPATCH6A: D-PATCH-6A

Row (ledger line 661): "6A: the customer reinstalls today's version with INSPIRE_SCHEMA empty and gives the App's service principal Can Query on a Claude chat endpoint". It is a customer-side remediation step for the REQ-405 "AI not available" report, not a code change.

- Grant half: installer already grants CAN_QUERY to the App's service principal on every chat model the agent roster can pick (app/installer/inspire_setup.py:2419-2444; commits 64808f835, a8f8b3cdf, both on origin/dev). REQ-405 is DONE with a LIVE-PASS in the ledger.
- INSPIRE_SCHEMA half: the schema-mode run-as-me regression (REQ-409) is SUPERSEDED by REQ-418 (verified on dev); a reinstall with INSPIRE_SCHEMA empty needs no code.
- No code change, no install, no App, job or Genie space created (nothing to delete under D-33).

D-PATCH-6A DUPLICATE cbd61fded superseded by REQ-405 (DONE, grant) and REQ-418 (schema-mode run-as-me); no change needed on origin/dev cbd61fded
DONE 0fa883397
