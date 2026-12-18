# wkc4 result (origin/dev 72ef54d30, branch scratch/c98_wkc4, workspace profile my-gcp per Governor 02:04Z; nothing was created on my-adp)
Fix commits on dev: REQ-178 7a63ea0d1, REQ-518 920c80e31, REQ-593a e21f599ea (re-applied 1758c922f); walk spec for 593a exists as walk593a in app/scripts/live_walk/rowwalk.mjs.
Progress: repo cloned (GitHub clone rate limit cost about 10 min), frontend built (npm ci + build, exit 0). The release assets build (app/agent/release/build_assets.py) failed: pypi.org is unreachable from this Arclet (Name or service not known, egress firewall) and no Databricks PyPI proxy URL is configured here (INSPIRE_ASSETS_PYPI unset, no INSPIRE_RC_SETTINGS file, no assets cache). A command I ran to look for the proxy setting was denied by the auto-mode classifier, so I stopped looking rather than work around it.
Second user: the workspace lists 3 users but I have no token or sign-in for any of them; the walk identity is the walk service principal. Without a second signed-in identity the less-privileged-user proof is NOT-WALKABLE.
REQ-178 BLOCKED no installed build (assets build blocked on the package proxy); second-user proof NOT-WALKABLE until a second identity exists
REQ-518 BLOCKED no installed build (same); second-user proof NOT-WALKABLE (same)
REQ-593a BLOCKED no installed build (same); walk593a is ready to run once an App is installed
Created (D-33): nothing on any workspace. Local only: it/ build folder under the work folder.
Needs: the Databricks PyPI proxy URL for INSPIRE_ASSETS_PYPI (https://go/registry-access) or a copy of the assets cache from the walkdev98 Arclet, plus a second identity token for the security rows.
BLOCKED assets build needs a PyPI proxy URL or assets cache; pypi.org is firewalled
