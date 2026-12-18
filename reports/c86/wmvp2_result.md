# wmvp2 result (REQ-099, REQ-091)
Build: origin/dev afa25caf1 (agent v1.6.2), dry-run release v1.6.2-rc.9 installed via the workspace installer (run 596570336243541) into new scratch App inspire-c98-wmvp2 on my-gcp. Leak scan 0 hits. Assets folder reused from an earlier build of the same version (public host blocked).
Fixture: neutral schema with customers and orders tables (3000 orders), read granted to the App service principal and to users.
REQ-099 NOT-WALKED (needs a built MVP App).
REQ-091 NOT-WALKED (needs two builds, one without an App).
INSTALLING run 596570336243541 my-gcp
