/**
 * 스도쿠 데이터 어댑터.
 *
 * sudoku.js 는 서버/오프라인 여부를 신경 쓰지 않고 이 어댑터만 호출한다.
 *
 *   MODE = "LOCAL"   - sudoku-core.js 의 내장 로직으로 오프라인 동작 (APK 기본)
 *   MODE = "SERVER"  - 원격 Flask 서버(app/)의 /api/new, /api/check 호출
 *
 * A안(오프라인 APK)에서 B안(서버+WebView)으로 바꾸려면 아래 MODE 와
 * SERVER_BASE 두 값만 수정하면 된다.
 */
(function (global) {
    "use strict";

    const MODE = "LOCAL"; // "LOCAL" 또는 "SERVER"
    const SERVER_BASE = ""; // SERVER 모드일 때 예: "https://sudoku.example.com"

    async function newPuzzle(opts) {
        const difficulty = opts.difficulty;
        const size = opts.size;

        if (MODE === "LOCAL") {
            const result = global.SudokuCore.generatePuzzle(difficulty, size);
            return {
                puzzle: result.puzzle,
                solution: result.solution,
                difficulty: difficulty,
                size: size,
            };
        }

        const res = await fetch(SERVER_BASE + "/api/new", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ difficulty: difficulty, size: size }),
        });
        return res.json();
    }

    async function checkBoard(board) {
        if (MODE === "LOCAL") {
            return { complete: global.SudokuCore.isBoardComplete(board) };
        }

        const res = await fetch(SERVER_BASE + "/api/check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ board: board }),
        });
        return res.json();
    }

    global.SudokuApi = {
        MODE: MODE,
        newPuzzle: newPuzzle,
        checkBoard: checkBoard,
    };
})(typeof window !== "undefined" ? window : this);
