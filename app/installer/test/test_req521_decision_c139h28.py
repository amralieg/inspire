"""REQ-521 (decision): the installer keeps the data-catalog pick under an advanced widget (default All) and offers `_inspire_ai` as the storage catalog.

Runs with `python -m unittest` (no pytest needed). Each rule is checked on the real installer module, then on a temp copy of
it with the behaviour broken: the same check must reject the copy.
"""
import importlib.util
import pathlib
import sys
import tempfile
import types
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import support  # noqa: E402

SRC = support.INSTALLER_DIR / "inspire_setup.py"


class Widgets:
    def __init__(self):
        self.calls = []

    def get(self, name):
        raise Exception("no such widget")

    def multiselect(self, name, default, choices, label):
        self.calls.append((name, default, list(choices)))


def load_copy(text):
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / "inspire_setup.py"
        p.write_text(text)
        spec = importlib.util.spec_from_file_location("inspire_setup_copy", p)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
    return mod


def decision_holds(mod):
    w = Widgets()
    mod.dbutils = types.SimpleNamespace(widgets=w)
    assert mod._place_data_picker(["cat_a", "cat_b"]) is True
    name, default, choices = w.calls[0]
    assert name.startswith("99_advanced"), f"data-catalog pick is not advanced: {name}"
    assert default == mod.DATA_ALL and choices[0] == mod.DATA_ALL, "default is not All"
    assert mod.CREATE_CHOICE == "Create new catalog _inspire_ai", mod.CREATE_CHOICE
    assert "_inspire_ai" not in mod.data_catalog_choices([("_inspire_ai", "MANAGED_CATALOG"), ("cat_a", "MANAGED_CATALOG")])


class Req521Decision(unittest.TestCase):
    def setUp(self):
        support.load_setup()  # stubs the SDK modules the copy imports

    def test_must_keep_real_installer(self):
        decision_holds(support.load_setup())

    def test_must_fail_planted_copies(self):
        text = SRC.read_text()
        for old, new in [('W_DATA = "99_advanced_data_catalogs_inspire_may_read"', 'W_DATA = "02_data_catalogs_inspire_may_read"'),
                         ('INSPIRE_CATALOG = "_inspire_ai"', 'INSPIRE_CATALOG = "inspire_main"')]:
            self.assertIn(old, text)
            with self.assertRaises(AssertionError):
                decision_holds(load_copy(text.replace(old, new, 1)))


if __name__ == "__main__":
    unittest.main()
