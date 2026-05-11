"""sudoku 모듈 단위 테스트."""

import pytest

from app.sudoku import (
    DIFFICULTY_BLANKS,
    generate_puzzle,
    generate_solution,
    is_board_complete,
)


def test_generate_solution_is_valid():
    """생성된 정답 보드는 완전한 유효 보드여야 한다."""
    board = generate_solution()
    assert is_board_complete(board)


def test_generate_solution_shape():
    """9x9 형태가 맞는지 확인."""
    board = generate_solution()
    assert len(board) == 9
    assert all(len(row) == 9 for row in board)


@pytest.mark.parametrize("difficulty", ["easy", "medium", "hard"])
def test_generate_puzzle_blanks(difficulty):
    """난이도별로 정확한 개수만큼 빈 칸이 있어야 한다."""
    puzzle, solution = generate_puzzle(difficulty)
    blanks = sum(1 for row in puzzle for v in row if v == 0)
    assert blanks == DIFFICULTY_BLANKS[difficulty]
    assert is_board_complete(solution)


def test_puzzle_subset_of_solution():
    """퍼즐의 모든 채워진 칸은 정답과 일치해야 한다."""
    puzzle, solution = generate_puzzle("easy")
    for r in range(9):
        for c in range(9):
            if puzzle[r][c] != 0:
                assert puzzle[r][c] == solution[r][c]


def test_is_board_complete_detects_empty():
    """빈 칸이 있으면 미완성으로 판정."""
    board = [[0] * 9 for _ in range(9)]
    assert not is_board_complete(board)


def test_is_board_complete_detects_invalid():
    """규칙 위반 보드는 미완성으로 판정."""
    board = [[1] * 9 for _ in range(9)]
    assert not is_board_complete(board)


def test_unknown_difficulty_defaults_to_easy():
    """알 수 없는 난이도는 easy로 처리된다."""
    puzzle, _ = generate_puzzle("impossible")
    blanks = sum(1 for row in puzzle for v in row if v == 0)
    assert blanks == DIFFICULTY_BLANKS["easy"]
