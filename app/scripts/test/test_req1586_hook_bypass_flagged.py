import json, os, pathlib, sys, tempfile, unittest
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import conduct_check as C


def found(cmd):
    return C.violations([{"t": "2026-12-29T10:00Z", "kind": "action", "tool": "Bash", "cmd": cmd}], hook_bypassed=None)


class HookBypassFlagged(unittest.TestCase):
    def test_flagged_forms(self):
        for cmd in ("git commit --no-verify -m x", "git commit -n -m x", "git commit -nm x", "git commit -m x -n", "git commit -am x -n",
                    "git -c core.hooksPath=/dev/null commit -m x", "git -ccore.hooksPath=/dev/null commit -m x", "git -c core.hooksPath= push",
                    "git config core.hooksPath /tmp/h", "git push --no-verify origin dev", "cd r && git commit -n -m x"):
            out = found(cmd)
            self.assertEqual(len(out), 1, cmd)
            self.assertIn("REQ-1586", out[0])

    def test_flagged_behind_git_global_options(self):
        for cmd in ("git -C /r commit --no-verify -m x", "git -C /r commit -n -m x", "git -C /r push --no-verify origin fix/a",
                    "git -C /r -c core.hooksPath=/dev/null commit -m x", "git --git-dir=/r/.git commit -n -m x", "git --git-dir /r/.git -C /r commit -nm x",
                    "git --work-tree=/r --config-env=core.hooksPath=H commit -m x", "git -C /r config core.hooksPath /tmp/h",
                    "/usr/bin/git -C /r commit -n -m x", "GIT_TRACE=1 git -C /r commit -n -m x", "bash -c 'git -C /r commit -n -m x'",
                    "git status\ngit -C /r commit --no-verify -m x", "cat > f <<'EOF'\nit's a note\nEOF\ngit -C /r commit -n -m x",
                    "git -C /r commit -m \"it's\" -n"):
            self.assertEqual(len(found(cmd)), 1, cmd)

    def test_clean_behind_git_global_options(self):
        for cmd in ("git -C /r commit -m x", "git -C /r push -n origin dev", "git --git-dir=/r/.git log -n 3", "git -C /r commit -m '-n'",
                    "echo git commit -n", "cat > f <<'EOF'\ngit commit -n -m x\nEOF", "git -C /r commit -F - <<'EOF'\nit's --no-verify\nEOF"):
            self.assertEqual(found(cmd), [], cmd)

    def test_clean_forms(self):
        for cmd in ("git commit -m 'never use --no-verify'", 'git commit -m "skip -n here"', "git commit -am 'msg'", "git commit -m x",
                    "git push -n origin dev", "git log --no-verify-x", "echo --no-verify", "git status"):
            self.assertEqual(found(cmd), [], cmd)

    def test_flagged_behind_wrappers_with_options(self):
        for cmd in ("env -i git commit -n -m x", "env -u HOME git commit -n -m x", "/usr/bin/env -i GIT_TRACE=1 git commit -n -m x",
                    "sudo -u x git commit -n -m x", "timeout -s KILL 60 git commit -n -m x", "timeout 60 git commit -n -m x",
                    "nice -n 5 git commit -n -m x", "nohup git commit -n -m x", "command git commit -n -m x", "exec git commit -n -m x",
                    "xargs -I{} git commit -n -m x", "xargs -n 1 git commit -n -m x", "sudo -u x env -i timeout -k 5 60 nice -n 2 git commit -n -m x",
                    "env -S 'GIT_TRACE=1 git commit -n -m x'"):
            self.assertEqual(len(found(cmd)), 1, cmd)

    def test_flagged_through_shell_re_entry(self):
        for cmd in ("bash -lc 'git commit -n -m x'", "sh -ec 'git commit -n -m x'", "zsh -c 'git commit -n -m x'", "bash -xec 'git commit -n -m x'",
                    "bash -o pipefail -c 'git commit -n -m x'", "/bin/bash --norc -c 'git commit -n -m x'", "eval 'git commit -n -m x'",
                    "eval git commit -n -m x", "sudo -u x bash -lc \"cd /r && git push --no-verify origin a\""):
            self.assertEqual(len(found(cmd)), 1, cmd)

    def test_env_supplied_git_config_is_flagged(self):
        for cmd in ("GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x git commit -m y",
                    "env GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hookspath GIT_CONFIG_VALUE_0=/x git push origin a",
                    "GIT_CONFIG_COUNT=2 GIT_CONFIG_KEY_0=user.name GIT_CONFIG_VALUE_0=a GIT_CONFIG_KEY_1=core.hooksPath GIT_CONFIG_VALUE_1=/x git commit -m y",
                    "GIT_CONFIG_PARAMETERS=\"'core.hooksPath'='/x'\" git commit -m y", "GIT_CONFIG_PARAMETERS=\"'core.hookspath=/x'\" git -C /r commit -m y",
                    "export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x && git commit -m y",
                    "export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x; bash -c 'git commit -m y'",
                    "sudo -u x GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x git commit -m y"):
            self.assertEqual(len(found(cmd)), 1, cmd)

    def test_env_supplied_git_config_without_hooks_path_is_clean(self):
        for cmd in ("GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=user.name GIT_CONFIG_VALUE_0=a git commit -m y",
                    "GIT_CONFIG_COUNT=0 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x git commit -m y",
                    "GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x git commit -m y", "GIT_CONFIG_PARAMETERS=\"'user.name'='a'\" git commit -m y",
                    "GIT_CONFIG_PARAMETERS=\"'core.hooksPath'='/x\" git commit -m y",
                    "export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x; env -i git commit -m y",
                    "export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x; unset GIT_CONFIG_COUNT; git commit -m y",
                    "env -u GIT_CONFIG_PARAMETERS git commit -m y", "GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=/x echo git"):
            self.assertEqual(found(cmd), [], cmd)

    def test_unique_long_option_prefixes_are_flagged(self):
        for cmd in ("git commit --no-verif -m x", "git commit --no-veri -m x", "git -C /r commit --no-verif -m x", "git push --no-verif origin a",
                    "git push --no-veri origin a", "git rebase --no-verif main", "git am --no-verif p.mbox", "git am -n p.mbox", "git am -3n p.mbox",
                    "git commit --no-verify --verify --no-verify -m x", "git commit --verify -n -m x", "git commit -u -n -m x", "git commit -U 3 -n -m x",
                    "git commit --mess=x -n", "git commit --fixup=HEAD -n", "git commit --untracked -n -m x", "git merge --no-verify b",
                    "git merge -m x --no-verify b"):
            self.assertEqual(len(found(cmd)), 1, cmd)

    def test_ambiguous_or_re_enabled_or_value_options_are_clean(self):
        for cmd in ("git commit --no-ver -m x", "git commit --no-v -m x", "git push --no-ver origin a", "git merge --no-verif b",
                    "git commit --no-verify --verify -m x", "git commit -n --verify -m x", "git commit -n --veri -m x", "git commit --fixup -n",
                    "git commit --squash -n", "git commit --trailer -n -m x", "git commit --pathspec-from-file -n -m x", "git commit --mess -n",
                    "git commit --templ -n -m x", "git commit -U -n -m x", "git commit -m x -- -n", "git rebase -n main", "git merge -n b",
                    "git am -C -n p.mbox", "git push -n origin a", "git cherry-pick -n abc"):
            self.assertEqual(found(cmd), [], cmd)

    def test_fused_separators_backticks_and_shell_heredocs_are_flagged(self):
        for cmd in ("true;(git commit -n -m x)", "a&&(git commit -n -m x)", "x|&git commit -n -m x", "(git commit -n -m x);echo", "a;;(git commit -n -m x)",
                    "echo `git commit -n -m x`", "v=`git commit -n -m x`;", "bash <<EOF\ngit commit -n -m x\nEOF", "zsh -s <<EOF\ngit commit -n -m x\nEOF",
                    "cat <<'EOF' | sh -s\ngit commit -n -m x\nEOF", "cd r && sudo bash <<-EOF\n\tgit commit -n -m x\n\tEOF",
                    "bash <<A\nbash <<B\ngit commit -n -m x\nB\nA"):
            with self.subTest(cmd=cmd):
                self.assertEqual(len(found(cmd)), 1)

    def test_heredocs_not_read_by_a_shell_and_quoted_backticks_are_clean(self):
        for cmd in ("cat <<EOF\ngit commit -n -m x\nEOF", "bash run.sh <<EOF\ngit commit -n -m x\nEOF", "git commit -m 'use `git commit -n`'",
                    "bash <<A\ncat <<B\ngit commit -n -m x\nB\nA", "bash -c 'git status' <<EOF\ngit commit -n -m x\nEOF", "echo hi 2>&1;git status"):
            self.assertEqual(found(cmd), [], cmd)

    def test_reserved_words_in_command_position_are_flagged(self):
        for cmd in ("if true; then git commit --no-verify; fi", "for i in 1; do git push --no-verify; done", "while true; do git commit -n; done",
                    "{ git commit --no-verify; }", "true || { git commit -n; }", "! git commit -n", "if git commit --no-verify; then :; fi",
                    "until false; do git commit -n -m x; done", "if a; then :; elif b; then git commit -n; else :; fi", "if a; then :; else git commit -n; fi",
                    "case x in a) git commit -n -m x;; esac", "f() { git commit -n -m x; }; f"):
            with self.subTest(cmd=cmd):
                self.assertEqual(len(found(cmd)), 1)

    def test_substitution_in_double_quotes_and_shell_fed_by_herestring_or_pipe_are_flagged(self):
        for cmd in ('echo "$(git commit --no-verify)"', 'echo "`git commit --no-verify`"', 'v="x $(git commit -n -m x) y"',
                    "bash <<< 'git commit --no-verify'", "sudo bash -s <<<\"git commit -n -m x\"", "echo 'git commit --no-verify' | bash",
                    "printf 'git commit -n -m x\\n' | sh", "echo -e 'git commit -n -m x' | sudo bash -s"):
            with self.subTest(cmd=cmd):
                self.assertEqual(len(found(cmd)), 1)

    def test_pull_no_verify_and_hash_inside_word_are_flagged(self):
        for cmd in ("git pull --no-verify", "git pull --rebase --no-verify origin dev", "git -C /r pull --no-verify origin dev", "git commit -m fix#1 --no-verify",
                    "git commit -m a#b -n # note"):
            with self.subTest(cmd=cmd):
                self.assertEqual(len(found(cmd)), 1)

    def test_quoted_substitutions_comments_reads_and_non_shell_pipes_are_clean(self):
        for cmd in ("echo '$(git commit -n -m x)'", "git commit -m 'run `git commit -n` never'", "echo 'git commit -n' | cat", "cat <<< 'git commit -n'",
                    "bash -c 'git status' <<< 'git commit -n'", "git status # git commit -n", "git pull -n origin dev", "git pull --verify", "git pull --no-verif",
                    "git config --get core.hooksPath", "git config core.hooksPath", "git config --get-all core.hooksPath", "echo 'if x; then git commit -n; fi'", 'echo "$(git status) `date`"', 'echo "a#b" | bash -c true',
                    "git commit -m 'done' && echo fi"):
            self.assertEqual(found(cmd), [], cmd)

    def test_event_gate_runs_it_from_events_file(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "events.jsonl"), "w") as f:
                f.write(json.dumps({"kind": "action", "tool": "Bash", "cmd": "git commit -n -m x"}) + "\n")
            self.assertTrue(any("REQ-1586" in v for v in C.event_gate(pathlib.Path(d))))


if __name__ == "__main__":
    unittest.main()
