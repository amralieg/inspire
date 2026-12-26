def with_label(name, label):
    return name if not label or label.lower() in name.lower() else f"{name} ({label})"


def unlabelled(names, label):
    return [n for n in names if label and label.lower() not in n.lower()]
