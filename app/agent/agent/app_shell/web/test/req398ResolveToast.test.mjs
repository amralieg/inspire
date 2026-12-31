// REQ-398 (ALREADY-ON-DEV, row-named): Resolve closes the record panel, the toast reads on at most two lines with Undo and Apply to N
// similar, and Undo reopens the same panel. The proof is the test "REQ-398: Resolve closes the record panel ..." in work.test.mjs,
// registered on import and run against the real built shell.
import './work.test.mjs';
