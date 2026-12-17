# walk595a (REQ-595, REQ-C65-006 live walk R03: two failed MVP builds) on dev bdf54958f, scratch workspace my-gcp
Build: origin/dev bdf54958f; release files built locally (frontend built, notebook assets patched, release.py build, tag v1.6.2). First installer run 1030188986657841 FAILED (platform: App compute STARTING after 5 min, same as walkdevr1d); resubmitted as run 509489190506379 SUCCESS. Scratch App inspire-c97-walk595a, App SP c789d1c6. Two small fixture tables (orders, customers) in a scratch schema, read granted to the App SP and the walk SP.
Step 1 (Discover launch): walk run 30164119033740 (journey.mjs --phase start).
R03 BLOCKED REQ-595 fixture run not finished: Discover must finish, then Implement on two use cases with a target the build identity cannot write, then walk walkc65006 with --failedrun and a sort-by-value click.
Not worked on: R01, R02, Medium or lower issues.
Created for D-33 cleanup (names held in the builder's local it/CREATED.txt): the App, the installer workspace folder, a temp schema with volume rel (358 MB), the fixture schema and its grants, the walks results folder, the App's Discover job.
WAITING 30164119033740 Discover launch walk, then Implement on two use cases with an unwritable target, then walkc65006 --failedrun
