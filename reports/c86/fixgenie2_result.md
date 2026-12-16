R01 PASS C94-GENIE-RELATED-LLMCALLS root cause: e80ada8d6 (rc.2 squash) made ranking-word questions need a named source word; page list/table words were not counted, so the rule gave no verdict and the topic model check ran as a 2nd call. Fix: page_scope_words in shell_agent.py on_topic (single call site of topic_by_rule, closing grep: 1 caller). v211 + f12: 54 passed with and without --noconftest; origin/dev-equivalent base: 1 failed (test_a_related_question_passes_the_same_check). noCompanyNames 9/9, notebook cmp ok, bundle leaves no diff (shell_agent not embedded). Code commit 8ce869e98.
NOTE rc2_ask_scope_test.py has 12 failures identical with and without this change (pre-existing, not touched).
CLEANUP: no workspace assets created; nothing to delete.
DONE 8ce869e98
