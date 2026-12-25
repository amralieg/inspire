// REQ-1293 (c132): run-figures and value/answers answered 500 before the session table existed (ISS-C86-01). Fixed on dev (25f2ef65e, again by REQ-1410).
// The row's proof is the missing-table suite: a fresh session answers 200 with empty figures and no answers, and a real permission failure still surfaces.
require('./c92MissingTable500.test.js');
