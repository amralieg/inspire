from conduct_common import VIEWPORTS, lacking, run_cli


def violations(text):
    return lacking(text, r"\bR0[34]\b", r"\b(?:pass|passes)\b", VIEWPORTS + ("screenshot",), "R03/R04 PASS lacks both viewports or a screenshot")

if __name__ == "__main__":
    run_cli(violations)
