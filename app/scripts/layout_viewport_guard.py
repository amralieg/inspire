from conduct_common import VIEWPORTS, lacking, run_cli


def violations(text):
    return lacking(text, r"\blayouts?\b", r"\b(?:pass|passes)\b", VIEWPORTS, "layout walk names no both-viewport result")

if __name__ == "__main__":
    run_cli(violations)
