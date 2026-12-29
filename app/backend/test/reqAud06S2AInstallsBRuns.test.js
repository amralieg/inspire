const { standingScenario } = require('./support/aud06Steps');

standingScenario('S2: A installs, B runs', [['A', 'build'], ['B', 'run']], 1);
