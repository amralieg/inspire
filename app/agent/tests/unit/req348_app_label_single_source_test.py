# REQ-348: the "App" output label was renamed once ('App: ...' -> 'Agentic App: ...', D-LABEL209) and 81 pins in test files the change never ran
# failed. The label has ONE source (the notebook's IMPLEMENT_OUTPUT_LABELS); a test pins it by reading it, never by retyping a retired spelling.
import pathlib
import re

from _nbload import implement_output_label

UNIT = pathlib.Path(__file__).parent
RETIRED = re.compile(r"""["'f(]Agentic App\b""")


def test_the_app_label_the_pins_read_is_the_one_the_notebook_writes_into_every_note_and_warning(agent_ns):
    label = implement_output_label("app")
    assert label == agent_ns["IMPLEMENT_OUTPUT_LABELS"]["app"], "one source for the label"
    assert label and not label.startswith("Agentic"), "REQ-348: D-LABEL209's 'Agentic App' spelling is retired, so 'App' stays the label"


def test_no_unit_test_pins_a_retired_spelling_of_the_app_label():
    stale = sorted(p.name for p in UNIT.glob("*_test.py") if p.name != pathlib.Path(__file__).name and RETIRED.search(p.read_text(errors="ignore")))
    assert stale == [], f"these tests pin a retired label spelling instead of reading implement_output_label('app'): {stale}"
