def check(dialog):
    out = []
    if "Copy diagnostics" in dialog["buttons"]:
        out.append("Copy diagnostics still present")
    if "Report issue" not in dialog["buttons"]:
        out.append("Report issue missing")
    if not dialog.get("shows_payload"):
        out.append("dialog does not show what is sent")
    if not (dialog.get("copy_button") and dialog.get("open_github_button")):
        out.append("dialog lacks Copy or Open GitHub")
    if not dialog.get("copies_on_open"):
        out.append("report is not copied when the dialog opens")
    return out


def main(argv):
    import json
    problems = check(json.load(open(argv[0])))
    print("\n".join(problems) or "OK")
    return 1 if problems else 0


if __name__ == "__main__":
    import sys
    sys.exit(main(sys.argv[1:]))
