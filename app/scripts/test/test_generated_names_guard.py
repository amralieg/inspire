import json, os, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import generated_names_guard as guard


def notebook(code):
    path = os.path.join(tempfile.mkdtemp(), "n.ipynb")
    with open(path, "w") as out:
        json.dump({"cells": [{"cell_type": "code", "source": code.splitlines(keepends=True)}]}, out)
    return path


class GeneratedNamesGuard(unittest.TestCase):
    def test_req_319_a_caller_without_its_definition_is_caught_and_a_complete_notebook_passes(self):
        broken = "def run(rows):\n    return inspire_group_one_value_held(rows)\nrun([])\n"
        whole = "import json\ndef held(rows):\n    return len(rows)\ndef run(rows):\n    return held(json.loads('[]')) + len(rows)\nrun([])\n"
        self.assertEqual(guard.undefined(guard.source_of(notebook(broken))), ["inspire_group_one_value_held"])
        self.assertEqual(guard.undefined(guard.source_of(notebook(whole))), [])
        self.assertEqual(guard.main([notebook(broken)]), 1)
        self.assertEqual(guard.main([notebook(whole)]), 0)


if __name__ == "__main__":
    unittest.main()
