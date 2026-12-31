import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _agentload import load_agent_namespace  # noqa: E402


@pytest.fixture(scope="module")
def ns():
    return load_agent_namespace()


def test_a_name_stored_with_html_entities_encodes_like_the_plain_name(ns):
    tag = ns["inspire_usecase_name_tag"]
    assert tag("Sales &amp; Marketing &lt;Q3&gt;") == tag("Sales & Marketing <Q3>") == "sales_marketing_q3"
    assert tag("Caf&#233; Scoring") == "cafe_scoring"


def test_a_plain_name_is_unchanged(ns):
    assert ns["inspire_usecase_name_tag"]("Predict Customer Churn") == "predict_customer_churn"
