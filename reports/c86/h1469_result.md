# h1469 result (REQ-1469)

Step 1: the product fix is already on origin/dev. Commit 77bd37ab8 (the launcher forwards 20_readable_tables and 21_metadata_snapshot to the child run) and the walker fix 79d1e7b71 are both ancestors of origin/dev 32288d39c. The 'Settings: no step reads params' half of the original row is REQ-1477 (open, separate row); the later readiness failures (jellyfish import, invalid segment_or_item) are not REQ-1469 classes.
Step 3 (live proof on my-uae, scratch App inspire-c98-h1469): scratch release v1.6.2-rc.9 (dry run) building from dev 32288d39c.
