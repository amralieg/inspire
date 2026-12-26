"""REQ-354 (PRESENT): Uninstall all deletes the build launcher jobs of every version; a stub that no longer deletes them is caught."""
from v354_build_jobs_uninstall_test import SESSION, UC, _Jobs, _inst, _job


def _jobs():
    return _Jobs([[_job(11, 1), _job(12, 2), _job(13, 3), _job(20, 1, uc="N02-U01")]])


def test_real_code_deletes_every_version_and_keeps_other_use_cases(agent_ns):  # must-keep
    jobs = _jobs()
    _inst(agent_ns, jobs)._implement_delete_build_jobs((SESSION, UC, 4))
    assert jobs.deleted == [11, 12, 13]


def test_planted_stub_that_deletes_nothing_is_caught(agent_ns):  # planted must-fail: the same check, on a stub with the behaviour broken
    jobs = _jobs()
    inst = _inst(agent_ns, jobs)
    inst._implement_delete_build_jobs = lambda key, versions=None: ([], [])
    inst._implement_delete_build_jobs((SESSION, UC, 4))
    assert jobs.deleted != [11, 12, 13], "the broken stub leaves the build jobs in place, which the real-code check above rejects"
