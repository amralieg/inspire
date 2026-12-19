REQ-1396 ALREADY-ON-DEV e70730c48 app/agent/tests/unit/v220_demo_chat_model_test.py: 10 passed on origin/dev febd13410; test_a_list_of_content_parts_is_joined_into_text fails on e70730c48~1 (AttributeError, 1 failed 9 passed), passes on dev
REQ-1396 ON-DEV: _chat_content_text (app/dbx_generate_demo_data.py) normalises list-shaped chat content before .strip; closing grep finds no other .strip on chat message content in app/*.py; earlier live walk wk1 PASS (scratch/c98_wk1 609c6312a). No code change, no live run, no resources created.
DONE 5c7c2ad59
