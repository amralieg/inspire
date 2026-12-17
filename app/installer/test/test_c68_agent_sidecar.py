"""C66-W09-ENOENT: the installer writes each agent notebook beside the App as a plain file (agent_notebooks/<name>.ipynb.json),
because the workspace turns the .ipynb in the source folder into a notebook object the deployed App does not carry."""
import hashlib
import pathlib
import unittest

import test_c51_agent_files as c51


class InstallerWritesTheAgentNotebookCopies(unittest.TestCase):
    def test_each_notebook_is_copied_byte_for_byte_as_a_plain_file_in_the_source_folder(self):
        files = c51.agent_files()
        seen = {}
        original = c51.setup._write_agent_sidecars

        def spy(source_folder, agent):
            original(source_folder, agent)
            for name in ("inspire_discover.ipynb", "inspire_generate.ipynb"):
                seen[name] = (pathlib.Path(source_folder) / "agent_notebooks" / f"{name}.json").read_bytes()

        c51.setup._write_agent_sidecars = spy
        try:
            _, _, _, error, _ = c51.run_step(files)
        finally:
            c51.setup._write_agent_sidecars = original
        self.assertIsNone(error)
        self.assertEqual(seen, {n: files[n] for n in ("inspire_discover.ipynb", "inspire_generate.ipynb")})

    def test_must_keep_the_copies_add_no_workspace_import(self):
        imports, _, _, error, _ = c51.run_step(c51.agent_files())
        self.assertIsNone(error)
        self.assertFalse([p for p in imports if "agent_notebooks" in p])

    def test_req1396_the_installer_signs_the_build_it_published(self):
        files = c51.agent_files()
        seen = {}
        original = c51.setup._write_publish_signature

        def spy(source_folder, agent):
            original(source_folder, agent)
            seen["sig"] = (pathlib.Path(source_folder) / "backend" / ".notebook_publish_sig").read_text()

        c51.setup._write_publish_signature = spy
        try:
            _, _, _, error, _ = c51.run_step(files)
        finally:
            c51.setup._write_publish_signature = original
        self.assertIsNone(error)
        digest = hashlib.sha256()
        for name in ("inspire_discover.ipynb", "inspire_generate.ipynb", "inspire_lib.py"):
            digest.update(name.encode())
            digest.update(files[name])
        self.assertEqual(seen["sig"], digest.hexdigest())


if __name__ == "__main__":
    unittest.main()
