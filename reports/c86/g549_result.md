# g549 result (REQ-549, docs content)
origin/dev 8233d896f already contains the REQ-549 fix (docs_content acc07a11e; merge 32725cdd4) and a live PASS on build v1.6.2-rc.7 (e5168e3f0) on my-aws (run 663293701736101). Docgen code changed since (agentPdf, pdfLayout), so it is re-proved on current dev.
Install: dry-run release v1.6.2-rc.9 from 8233d896f, installer run 257328101215582 SUCCESS on my-gcp, scratch App inspire-c98-g549 https://inspire-c98-g549-8259555029405006.gcp.databricksapps.com.
Fixture: schema c98_wk8_inst.c98_g549_fx (4 neutral tables), SP granted read.
Next: discovery launch walk submitted (journey.mjs --phase start), then journey_docs.mjs on the session.
WAITING discovery-launch-walk my-gcp read results under /Workspace/Users/amr.ali@databricks.com/c98-g549-walks, then submit journey_docs.mjs --session <id>
