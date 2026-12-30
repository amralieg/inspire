def table_choices(sources, catalogs, candidates):
    return {s: candidates.get(s, []) for s in sources if s.split(".")[0] not in set(catalogs)}
