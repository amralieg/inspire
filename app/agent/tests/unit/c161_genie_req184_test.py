from pathlib import Path


def test_run_again_reads_source_with_person_token_and_sanitizes_refusals():
    source = (Path(__file__).parents[3] / "backend" / "server.js").read_text()
    route = source[source.index("app.post('/api/run/:runId/again'"):source.index("const MODEL_ACCESS_BLOCK")]
    refusal = source[source.index("async function refuseRunAgain"):source.index("async function taskValuesOfRun")]
    assert "const readToken = personTokenOf(req);" in route
    assert "dbFetch(req.dbHost, readToken, `/api/2.1/jobs/runs/get?" in route
    assert "taskValuesOfRun(req, run, readToken)" in route
    assert "apiRefusalText(action, response.status, refusalBody)" in refusal
    assert "the signed-in person needs CAN VIEW" in refusal
    assert "principal: person" in refusal
