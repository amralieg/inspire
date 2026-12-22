def unwatched(running_runs, watchers):
    return sorted(set(running_runs) - set(watchers))
