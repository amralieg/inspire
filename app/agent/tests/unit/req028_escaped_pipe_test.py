"""REQ-028: an answer's table keeps a cell that holds an escaped pipe as one cell."""
import os
import sys

SERVER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "agent", "app_shell", "server")
if SERVER not in sys.path:
    sys.path.insert(0, SERVER)

import shell_agent  # noqa: E402


def test_req028_a_table_cell_with_an_escaped_pipe_is_one_cell():
    assert shell_agent.table_cells("| Name | Note |") == ["Name", "Note"]
    assert shell_agent.table_cells(r"| a \| b | 5 |") == ["a | b", "5"]
    table = "Intro.\n| Name | Note |\n|---|---|\n" + r"| a \| b | 5 |" + "\n"
    assert shell_agent.drop_tables(table) == table
