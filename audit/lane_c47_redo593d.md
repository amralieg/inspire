| test | class | evidence | cause |
|---|---|---|---|
| v172_message_interpolation_gate_test (probe-raise cases + every_value_...reviewed_list) | REGRESSION | base b1f0c4d0 reports extra ('_read','why'); REQ-593d/593e, w77 7e2313da; app/agent/agent/inspire_lib.py DeepEvidence._read | `why` local interpolated into DeepEvidencePolicied message; inlined the two constant choices so the gate sees constants plus the table name |
