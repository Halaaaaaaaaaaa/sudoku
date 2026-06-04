/**
 * 스도쿠 핵심 로직 (오프라인용).
 *
 * app/sudoku.py 의 파이썬 로직을 자바스크립트로 포팅한 것이다.
 * 서버 없이 브라우저/WebView 안에서 퍼즐 생성·검증을 수행한다.
 * 내부 표현은 항상 정수(1..N)이며, 16x16의 10~16을 a~g로 보여주는 것은
 * 클라이언트(sudoku.js)가 담당한다.
 */
(function (global) {
    "use strict";

    const SUPPORTED_SIZES = [9, 16];

    const DIFFICULTY_BLANKS_BY_SIZE = {
        9: { easy: 35, medium: 45, hard: 55 },
        16: { easy: 80, medium: 120, hard: 160 },
    };

    function boxSize(size) {
        const bs = Math.round(Math.sqrt(size));
        if (bs * bs !== size) {
            throw new Error("size " + size + " is not a perfect square");
        }
        return bs;
    }

    // Fisher-Yates 셔플 (제자리)
    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function range(n) {
        const out = [];
        for (let i = 0; i < n; i++) out.push(i);
        return out;
    }

    function generateSolution(size) {
        size = size || 9;
        const bs = boxSize(size);

        const base = [];
        for (let r = 0; r < size; r++) {
            const row = [];
            for (let c = 0; c < size; c++) {
                row.push(((bs * (r % bs) + Math.floor(r / bs) + c) % size) + 1);
            }
            base.push(row);
        }

        // 같은 밴드 내에서 행 셔플
        let rowOrder = [];
        for (let band = 0; band < bs; band++) {
            const rows = [];
            for (let i = 0; i < bs; i++) rows.push(band * bs + i);
            shuffle(rows);
            rowOrder = rowOrder.concat(rows);
        }

        // 같은 스택 내에서 열 셔플
        let colOrder = [];
        for (let stack = 0; stack < bs; stack++) {
            const cols = [];
            for (let i = 0; i < bs; i++) cols.push(stack * bs + i);
            shuffle(cols);
            colOrder = colOrder.concat(cols);
        }

        // 밴드(가로 박스 줄) 자체를 셔플
        const bandOrder = shuffle(range(bs));
        const newRowOrder = [];
        for (const band of bandOrder) {
            for (let i = 0; i < bs; i++) newRowOrder.push(rowOrder[band * bs + i]);
        }
        rowOrder = newRowOrder;

        // 스택(세로 박스 줄)을 셔플
        const stackOrder = shuffle(range(bs));
        const newColOrder = [];
        for (const stack of stackOrder) {
            for (let i = 0; i < bs; i++) newColOrder.push(colOrder[stack * bs + i]);
        }
        colOrder = newColOrder;

        // 숫자 재라벨링
        const relabel = [];
        for (let i = 1; i <= size; i++) relabel.push(i);
        shuffle(relabel);

        const result = [];
        for (let r = 0; r < size; r++) {
            const row = [];
            for (let c = 0; c < size; c++) {
                row.push(relabel[base[rowOrder[r]][colOrder[c]] - 1]);
            }
            result.push(row);
        }
        return result;
    }

    function generatePuzzle(difficulty, size) {
        difficulty = difficulty || "easy";
        size = size || 9;
        if (SUPPORTED_SIZES.indexOf(size) === -1) size = 9;

        const blanksTable = DIFFICULTY_BLANKS_BY_SIZE[size];
        if (!(difficulty in blanksTable)) difficulty = "easy";

        const solution = generateSolution(size);
        const puzzle = solution.map((row) => row.slice());

        const blanks = blanksTable[difficulty];
        const cells = [];
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) cells.push([r, c]);
        }
        shuffle(cells);

        for (let i = 0; i < blanks; i++) {
            const cell = cells[i];
            puzzle[cell[0]][cell[1]] = 0;
        }

        return { puzzle: puzzle, solution: solution };
    }

    function setEquals(set, expected) {
        if (set.size !== expected.size) return false;
        for (const v of set) {
            if (!expected.has(v)) return false;
        }
        return true;
    }

    function isBoardComplete(board) {
        const n = board.length;
        if (SUPPORTED_SIZES.indexOf(n) === -1) return false;
        if (board.some((row) => row.length !== n)) return false;

        const bs = boxSize(n);

        for (const row of board) {
            if (row.indexOf(0) !== -1) return false;
        }

        const expected = new Set();
        for (let i = 1; i <= n; i++) expected.add(i);

        for (let r = 0; r < n; r++) {
            if (!setEquals(new Set(board[r]), expected)) return false;
        }
        for (let c = 0; c < n; c++) {
            const col = new Set();
            for (let r = 0; r < n; r++) col.add(board[r][c]);
            if (!setEquals(col, expected)) return false;
        }
        for (let br = 0; br < bs; br++) {
            for (let bc = 0; bc < bs; bc++) {
                const box = new Set();
                for (let r = br * bs; r < br * bs + bs; r++) {
                    for (let c = bc * bs; c < bc * bs + bs; c++) box.add(board[r][c]);
                }
                if (!setEquals(box, expected)) return false;
            }
        }
        return true;
    }

    global.SudokuCore = {
        SUPPORTED_SIZES: SUPPORTED_SIZES,
        generateSolution: generateSolution,
        generatePuzzle: generatePuzzle,
        isBoardComplete: isBoardComplete,
    };
})(typeof window !== "undefined" ? window : this);
