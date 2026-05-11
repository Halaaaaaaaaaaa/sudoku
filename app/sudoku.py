"""
스도쿠 보드 생성 및 검증 로직.

- 9x9 또는 16x16 격자에서 완성된 보드를 만든 뒤,
- 난이도에 맞춰 셀을 비워 퍼즐을 생성한다.
- 사용자가 입력한 값에 대한 검증 함수도 제공한다.

내부 표현은 항상 정수다(1..N). 16x16의 경우 10~16을 화면에서 a~g로 보여주는 일은 클라이언트가 담당한다.
"""

from __future__ import annotations

import random
from copy import deepcopy
from math import isqrt
from typing import Dict, List, Tuple

Board = List[List[int]]

SUPPORTED_SIZES: Tuple[int, ...] = (9, 16)

DIFFICULTY_BLANKS_BY_SIZE: Dict[int, Dict[str, int]] = {
    9: {"easy": 35, "medium": 45, "hard": 55},
    16: {"easy": 80, "medium": 120, "hard": 160},
}

# 9x9 기본값 (하위 호환)
DIFFICULTY_BLANKS: Dict[str, int] = DIFFICULTY_BLANKS_BY_SIZE[9]


def _box_size(size: int) -> int:
    bs = isqrt(size)
    if bs * bs != size:
        raise ValueError(f"size {size} is not a perfect square")
    return bs


def generate_solution(size: int = 9) -> Board:
    """
    완성된 size x size 스도쿠 보드 한 판을 생성한다.

    백트래킹 대신 표준 라틴 사각형 패턴
        cell(r, c) = (bs * (r % bs) + r // bs + c) % size + 1
    을 사용한 뒤, 행/열을 박스 경계 내에서 셔플하고, 박스 밴드/스택을 셔플하고,
    숫자를 무작위로 재라벨링한다. 16x16에서도 즉시 끝난다.
    """
    bs = _box_size(size)

    base: Board = [
        [(bs * (r % bs) + r // bs + c) % size + 1 for c in range(size)]
        for r in range(size)
    ]

    # 같은 밴드 내에서 행 셔플
    row_order: List[int] = []
    for band in range(bs):
        rows = list(range(band * bs, band * bs + bs))
        random.shuffle(rows)
        row_order.extend(rows)

    # 같은 스택 내에서 열 셔플
    col_order: List[int] = []
    for stack in range(bs):
        cols = list(range(stack * bs, stack * bs + bs))
        random.shuffle(cols)
        col_order.extend(cols)

    # 밴드(가로 박스 줄) 자체를 셔플
    band_order = list(range(bs))
    random.shuffle(band_order)
    row_order = [row_order[band * bs + i] for band in band_order for i in range(bs)]

    # 스택(세로 박스 줄)을 셔플
    stack_order = list(range(bs))
    random.shuffle(stack_order)
    col_order = [col_order[stack * bs + i] for stack in stack_order for i in range(bs)]

    # 숫자 재라벨링
    relabel = list(range(1, size + 1))
    random.shuffle(relabel)

    return [
        [relabel[base[row_order[r]][col_order[c]] - 1] for c in range(size)]
        for r in range(size)
    ]


def generate_puzzle(difficulty: str = "easy", size: int = 9) -> Tuple[Board, Board]:
    """
    난이도와 크기에 맞춰 퍼즐과 정답 보드를 함께 반환한다.

    반환: (puzzle, solution)
        puzzle  - 0이 빈 칸인 size x size 보드
        solution - 완성된 정답 보드
    """
    if size not in SUPPORTED_SIZES:
        size = 9
    blanks_table = DIFFICULTY_BLANKS_BY_SIZE[size]
    if difficulty not in blanks_table:
        difficulty = "easy"

    solution = generate_solution(size)
    puzzle = deepcopy(solution)

    blanks = blanks_table[difficulty]
    cells = [(r, c) for r in range(size) for c in range(size)]
    random.shuffle(cells)

    for r, c in cells[:blanks]:
        puzzle[r][c] = 0

    return puzzle, solution


def is_board_complete(board: Board) -> bool:
    """보드가 전부 채워졌고 스도쿠 규칙을 만족하는지 검사."""
    n = len(board)
    if n not in SUPPORTED_SIZES:
        return False
    if any(len(row) != n for row in board):
        return False

    bs = _box_size(n)

    for row in board:
        if 0 in row:
            return False

    expected = set(range(1, n + 1))

    for r in range(n):
        if set(board[r]) != expected:
            return False
    for c in range(n):
        if {board[r][c] for r in range(n)} != expected:
            return False
    for br in range(bs):
        for bc in range(bs):
            box = {
                board[r][c]
                for r in range(br * bs, br * bs + bs)
                for c in range(bc * bs, bc * bs + bs)
            }
            if box != expected:
                return False
    return True
