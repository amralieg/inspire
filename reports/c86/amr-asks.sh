#!/bin/bash
# D-33 leftovers on my-adp from the qaud03 lineage (delete was denied to the builder)
databricks apps delete inspire-c98-qaud03r1 --profile my-adp
for f in inspire-install-c98-qaud03 c98qaud03r1 c98qaud03r1s; do
  databricks workspace delete /Workspace/Users/amr.ali@databricks.com/$f --recursive --profile my-adp
done
