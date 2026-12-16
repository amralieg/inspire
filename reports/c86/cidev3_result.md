cidev3 submitted on dev 662f977882 (all suites incl. installer; 105 shards each, max-parallel 24)
my-aws run 337961500443896 RUNNING
my-gcp run 27302723372684 RUNNING
cidev2 baseline 6b630852a: my-adp 704108702290413 and my-aws 19239081723942 still RUNNING at submit time
Next: when all four end, run `python app/scripts/ci/ci_reds.py my-aws:337961500443896 my-gcp:27302723372684 my-adp:704108702290413 my-aws:19239081723942`, classify reds new vs pre-existing (walkpick, w63Scale600, shell_agent topic rule commits 2d911409f/662f97788).
WAITING 337961500443896 my-aws, 27302723372684 my-gcp: read reds with ci_reds.py once ended, compare to cidev2 baseline runs
