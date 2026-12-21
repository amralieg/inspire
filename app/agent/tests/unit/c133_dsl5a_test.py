"""D-SL-5A (REQ-354): Uninstall all deletes the build launcher jobs of every version of the use case and nothing else.
Row-named proof through the real uninstall path; the fix is on dev, the stateful fakes are those of v354_build_jobs_uninstall_test."""
from v143_vibes_test import BUILT, _locked, _run
from v354_build_jobs_uninstall_test import SESSION, UC, _Jobs, _inst, _job, _left_by_two, _with_app


def test_dsl5a_each_build_launcher_job_of_every_version_is_deleted_and_other_use_cases_stay(agent_ns):
    jobs = _Jobs([[_job(11, 1), _job(12, 2), _job(13, 3), _job(20, 1, uc="N02-U01")]])
    warnings, notes = _inst(agent_ns, jobs)._implement_delete_build_jobs((SESSION, UC, 4))
    assert warnings == [] and notes == []
    assert jobs.deleted == [11, 12, 13]


def test_dsl5a_uninstall_all_deletes_the_launcher_jobs_and_the_done_message_says_so(agent_ns):
    jobs = _Jobs([[_job(31, 1), _job(32, 2), _job(33, 3, uc="N02-U01")]])
    inst, previous = _locked(agent_ns)
    inst.implement_table = ""
    inst._implement_api = _with_app(jobs)
    inst._implement_carried = lambda target: (dict(BUILT), _left_by_two())
    inst._implement_mvp_dirs = lambda uc, key: {"use_case": "/W/impl/N01", "mvp": "/W/impl/N01/mvp", "version": f"/W/impl/N01/mvp/v{key[2]}"}
    inst._implement_folder_objects = lambda folder: []
    inst._implement_delete_digest = lambda uc, digest: []
    assert _run(inst, dict(previous, uninstall=True)) == "uninstalled"
    assert sorted(j for j in jobs.deleted if j != 77) == [31, 32]
    done = [e for e in inst.emitted if e.get("step_name") == "Done"][-1]
    assert "build jobs of every version" in done["message"]
