const { standingScenario } = require('./support/aud06Steps');

standingScenario('S3: A installs, B builds, C runs', [['A', 'build'], ['B', 'build'], ['C', 'run']], 1);
