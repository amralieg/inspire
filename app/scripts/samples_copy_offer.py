def copy_offer(source, step):
    if source.split(".")[0] == "samples":
        return {"step": step, "offer": f"Copy {source} into your catalog", "blocks": False}
    return None
