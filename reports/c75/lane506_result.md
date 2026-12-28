# lane506 result (REQ-506 carry onto dev)

Finding: the premise is false. Nothing to carry.

- `origin/int/rc14` does not exist on the remote (`git ls-remote origin 'refs/heads/int/*'` lists only `int/ui01`).
- `b57c73b09` ("merge tour hash-restore fix (c19_tour, rc.6) ...") IS an ancestor of `origin/dev` (`git merge-base --is-ancestor b57c73b09 origin/dev` = true). dev is 4426 commits past it.
- `git log origin/dev --grep REQ-506` finds 83 commits on dev, including fa4295386, cb33a5f5b, 5f23bccda, ecf4a166c, 024696196, 071bd8fd0, 6c1de029b, 082c1f114. `git log origin/dev..origin/int/rc14` is empty / the ref is absent.
- The ledger row for REQ-527 ("REQ-506 work in int/rc14 b57c73b09") is stale: it was written before rc14 merged into dev.

Cherry-picks: none. Conflicts: none. Bundle/notebook files: untouched (no code change), so no regeneration.
Tests run: none (no change to test). Head SHA = origin/dev cec109642 plus this report only.

Not done: REQ-506 UI acceptance (the ledger says Amr picks a design from the wireframes). That is a product question, not a carry.

BLOCKED nothing to carry: REQ-506 already on dev (b57c73b09 is an ancestor of dev cec109642; int/rc14 ref absent)
