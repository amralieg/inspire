from v164_inside_inspire_deploy_test import FOLDER, LIVE_HOSTED, LIVE_RECORD, _folders, _pruning


def _record(version, state="ready"):
    return dict(LIVE_RECORD, state=state, spec_version=version, hosted=dict(LIVE_HOSTED, source=f"{FOLDER}/v{version}", version=version))


def test_a_record_saved_at_the_new_version_prunes_the_older_folders_and_the_held_one_it_replaced(agent_ns):
    inst, deleted, _calls, _asked = _pruning(agent_ns, _folders(2, 3, 4), held=[3])
    inst._implement_app_hosted_prune((5150, "N01-U01", 4), _record(4))
    assert sorted(path for path, _recursive in deleted) == [f"{FOLDER}/v2", f"{FOLDER}/v3"]


def test_a_record_still_at_the_old_version_prunes_nothing(agent_ns):
    inst, deleted, _calls, _asked = _pruning(agent_ns, _folders(2, 3, 4), held=[3])
    inst._implement_app_hosted_prune((5150, "N01-U01", 4), _record(2))
    assert deleted == []
