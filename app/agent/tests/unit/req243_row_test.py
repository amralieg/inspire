"""REQ-243 row guard: the Data Filter label reaches the use case (1-2 word label in the name, longer label in the subtitle).

Must-fail: a stub labeller that does nothing leaves the use case without the label, and the check below catches it.
Must-keep: the real ensure_data_filter_labels puts the label where the rule says.
"""
from req243_label_routing_test import scoped, use_case  # noqa: F401


def label_reaches_use_case(ns, label):
    ucs = [use_case("Realign Supplier Territories")]
    ns["ensure_data_filter_labels"](ucs, label=label)
    uc = ucs[0]
    return uc.get("scope_label") == label and (label in uc["Name"] or len(label.split()) > 2)


def test_planted_labeller_that_drops_the_label_is_caught(scoped):
    broken = dict(scoped)
    broken["ensure_data_filter_labels"] = lambda ucs, **kw: {"subtitled": 0, "fallback": 0}
    assert not label_reaches_use_case(broken, "Japan US")
    assert not label_reaches_use_case(broken, "Japan and US")


def test_real_labeller_keeps_the_label_for_short_and_long_labels(scoped):
    assert label_reaches_use_case(scoped, "Japan US")
    assert label_reaches_use_case(scoped, "Japan and US")


def test_a_three_word_label_is_in_the_subtitle_and_not_the_name_and_a_short_one_the_reverse(scoped):
    from v120_gate_recalibration_test import make
    for label, in_name in (("Japan and US", False), ("Japan US", True)):
        uc = use_case("Realign Supplier Territories")
        uc.update({"Analytics Technique": "Predictive Modeling", "Statement": "Territories drift each quarter. More detail follows."})
        scoped["ensure_data_filter_labels"]([uc], label=label)
        obj = make(scoped)
        assert (label in obj._inspire_name_with_technique(uc)) is in_name
        assert (f"Scope: {label}." in obj._inspire_subtitle(uc)) is (not in_name)
