"""REQ-135: a Discover run writes both the strategy PDF and the use case Excel when no output choice is passed; a choice passed is kept."""


def test_no_choice_passed_means_use_cases_pdf_and_excel(agent_ns):
    pick = agent_ns["generate_choice_list"]
    for raw in (None, "", " , "):
        assert pick(raw) == ["use cases", "PDF Catalog", "Excel Catalog"]


def test_a_choice_passed_is_kept(agent_ns):
    pick = agent_ns["generate_choice_list"]
    assert pick("use cases") == ["use cases"]
    assert pick("use cases, PDF Catalog") == ["use cases", "PDF Catalog"]


def test_the_launch_widget_defaults_to_both(agent_ns):
    made = {}

    class Widgets:
        def text(self, name, default, label):
            made[name] = default

        def __getattr__(self, name):
            return lambda *a, **k: None

        def get(self, name):
            raise Exception("none")

    ns = agent_ns
    original = ns["dbutils"] if "dbutils" in ns else None
    ns["dbutils"] = type("D", (), {"widgets": Widgets()})()
    try:
        ns["create_widgets"]()
    finally:
        if original is None:
            del ns["dbutils"]
        else:
            ns["dbutils"] = original
    assert made["22_generate"] == "use cases,PDF Catalog,Excel Catalog"
