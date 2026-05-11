/**
 * 스도쿠 웹 클라이언트.
 *
 * - 서버에서 9x9 또는 16x16 퍼즐을 받아 보드를 렌더링한다.
 * - 셀 선택, 같은 숫자 하이라이트, 키보드 입력/지우기를 처리한다.
 * - 충돌(같은 행/열/박스에 중복)이 있으면 빨갛게 표시한다.
 * - 16x16에서는 10~16을 a~g로 표시하고, 키보드도 a~g를 받는다.
 */

(() => {
    const boardEl = document.getElementById("board");
    const statusEl = document.getElementById("status");
    const difficultyEl = document.getElementById("difficulty");
    const sizeEl = document.getElementById("size");
    const hintEl = document.getElementById("hint");
    const numpadEl = document.getElementById("numpad");
    const timerEl = document.getElementById("timer");

    let timerStart = 0;
    let timerInterval = null;

    let puzzle = [];
    let solution = [];
    let current = [];
    let size = 9;
    let boxSize = 3;
    let selected = { row: -1, col: -1 };

    function setStatus(message, type = "") {
        statusEl.textContent = message;
        statusEl.className = "status" + (type ? ` ${type}` : "");
    }

    function formatElapsed(ms) {
        const total = Math.floor(ms / 1000);
        const m = Math.floor(total / 60);
        const s = total % 60;
        return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function tickTimer() {
        timerEl.textContent = formatElapsed(Date.now() - timerStart);
    }

    function startTimer() {
        if (timerInterval !== null) return; // 이미 돌고 있으면 무시
        timerStart = Date.now();
        timerInterval = setInterval(tickTimer, 1000);
    }

    function stopTimer() {
        if (timerInterval !== null) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    function resetTimer() {
        stopTimer();
        timerStart = 0;
        timerEl.classList.remove("stopped");
        timerEl.textContent = "00:00";
    }

    function finishTimer() {
        if (timerInterval === null && timerStart === 0) return;
        stopTimer();
        if (timerStart) tickTimer();
        timerEl.classList.add("stopped");
    }

    function valueToText(v) {
        if (v === 0) return "";
        if (v <= 9) return String(v);
        return String.fromCharCode("A".charCodeAt(0) + v - 10); // 10→A … 16→G
    }

    function keyToValue(key) {
        if (key >= "1" && key <= "9") return parseInt(key, 10);
        if (key.length === 1) {
            const c = key.toLowerCase().charCodeAt(0);
            const base = "a".charCodeAt(0);
            if (c >= base && c <= base + 6) {
                const v = 10 + (c - base); // a→10 … g→16
                if (v <= size) return v;
            }
        }
        return null;
    }

    function updateHint() {
        if (size === 16) {
            hintEl.textContent = "숫자 입력: 키보드 1~9, A~G 또는 아래 버튼 / 지우기: Backspace · Delete · 0";
        } else {
            hintEl.textContent = "숫자 입력: 키보드 1~9 또는 아래 버튼 / 지우기: Backspace · Delete · 0";
        }
    }

    function renderNumpad() {
        const counts = new Array(size + 1).fill(0);
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const v = current[r][c];
                if (v >= 1 && v <= size) counts[v]++;
            }
        }

        numpadEl.innerHTML = "";
        numpadEl.className = `numpad size-${size}`;

        for (let v = 1; v <= size; v++) {
            if (counts[v] >= size) continue; // 보드에 N번 모두 들어간 값은 숨김
            const btn = document.createElement("button");
            btn.type = "button";
            btn.dataset.num = String(v);
            btn.textContent = valueToText(v);
            if (size === 16) {
                // 1~9 → 1행, A~G(10~16) → 2행. 빠진 버튼이 있어도 자리가 밀리지 않도록 좌표 고정.
                if (v <= 9) {
                    btn.style.gridColumn = String(v);
                    btn.style.gridRow = "1";
                } else {
                    btn.style.gridColumn = String(v - 9);
                    btn.style.gridRow = "2";
                }
            }
            numpadEl.appendChild(btn);
        }

        const erase = document.createElement("button");
        erase.type = "button";
        erase.dataset.num = "0";
        erase.className = "erase";
        erase.textContent = "지우기";
        if (size === 16) {
            erase.style.gridColumn = "8 / span 2";
            erase.style.gridRow = "2";
        }
        numpadEl.appendChild(erase);
    }

    function renderBoard() {
        boardEl.innerHTML = "";
        boardEl.className = `board size-${size}`;
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const cell = document.createElement("div");
                cell.className = "cell";
                cell.dataset.row = r;
                cell.dataset.col = c;

                const value = current[r][c];
                if (value !== 0) {
                    cell.textContent = valueToText(value);
                }
                if (puzzle[r][c] !== 0) {
                    cell.classList.add("given");
                }
                cell.addEventListener("click", () => selectCell(r, c));
                boardEl.appendChild(cell);
            }
        }
        updateHighlights();
        markConflicts();
        renderNumpad();
    }

    function selectCell(r, c) {
        selected = { row: r, col: c };
        updateHighlights();
    }

    function updateHighlights() {
        const selVal = selected.row >= 0 ? current[selected.row][selected.col] : 0;
        document.querySelectorAll(".cell").forEach(cell => {
            cell.classList.remove("selected", "highlight", "peer");
            const r = +cell.dataset.row;
            const c = +cell.dataset.col;

            if (r === selected.row && c === selected.col) {
                cell.classList.add("selected");
            } else if (selVal !== 0 && current[r][c] === selVal) {
                cell.classList.add("highlight");
            } else if (selected.row >= 0 && (r === selected.row || c === selected.col)) {
                cell.classList.add("peer");
            }
        });
    }

    function markConflicts() {
        document.querySelectorAll(".cell").forEach(cell => cell.classList.remove("error"));

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                const v = current[r][c];
                if (v === 0) continue;
                if (hasConflict(r, c, v)) {
                    const idx = r * size + c;
                    boardEl.children[idx].classList.add("error");
                }
            }
        }
    }

    function hasConflict(row, col, num) {
        for (let i = 0; i < size; i++) {
            if (i !== col && current[row][i] === num) return true;
            if (i !== row && current[i][col] === num) return true;
        }
        const br = Math.floor(row / boxSize) * boxSize;
        const bc = Math.floor(col / boxSize) * boxSize;
        for (let r = br; r < br + boxSize; r++) {
            for (let c = bc; c < bc + boxSize; c++) {
                if ((r !== row || c !== col) && current[r][c] === num) return true;
            }
        }
        return false;
    }

    function inputNumber(num) {
        startTimer(); // 숫자/알파벳/지우기를 누른 시점부터 카운트 시작
        if (selected.row < 0) return;
        const { row, col } = selected;
        if (puzzle[row][col] !== 0) return;
        current[row][col] = num;
        renderBoard();
        if (isBoardFull()) {
            checkBoard();
        }
    }

    function isBoardFull() {
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (current[r][c] === 0) return false;
            }
        }
        return true;
    }

    async function loadNewPuzzle() {
        setStatus("새 퍼즐을 생성 중...");
        try {
            const res = await fetch("/api/new", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    difficulty: difficultyEl.value,
                    size: parseInt(sizeEl.value, 10),
                }),
            });
            const data = await res.json();
            puzzle = data.puzzle;
            solution = data.solution;
            size = data.size;
            boxSize = Math.round(Math.sqrt(size));
            current = puzzle.map(row => [...row]);
            selected = { row: -1, col: -1 };
            updateHint();
            renderBoard();
            setStatus("");
            resetTimer();
        } catch (e) {
            setStatus("퍼즐 로드 실패", "error");
        }
    }

    async function checkBoard() {
        try {
            const res = await fetch("/api/check", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ board: current }),
            });
            const data = await res.json();
            if (data.complete) {
                finishTimer();
                setStatus(`🎉 정답입니다! 걸린 시간 ${timerEl.textContent}`, "success");
            } else {
                setStatus("아직 정답이 아니에요. 다시 확인해보세요.", "error");
            }
        } catch (e) {
            setStatus("검증 실패", "error");
        }
    }

    function showSolution() {
        stopTimer();
        timerEl.classList.add("stopped");
        current = solution.map(row => [...row]);
        renderBoard();
        setStatus("정답을 표시했습니다.", "");
    }

    document.addEventListener("keydown", (e) => {
        if (selected.row < 0) return;
        if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
            inputNumber(0);
            return;
        }
        if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            let { row, col } = selected;
            const max = size - 1;
            if (e.key === "ArrowUp") row = Math.max(0, row - 1);
            if (e.key === "ArrowDown") row = Math.min(max, row + 1);
            if (e.key === "ArrowLeft") col = Math.max(0, col - 1);
            if (e.key === "ArrowRight") col = Math.min(max, col + 1);
            selectCell(row, col);
            return;
        }
        const v = keyToValue(e.key);
        if (v !== null) {
            inputNumber(v);
        }
    });

    numpadEl.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-num]");
        if (!btn) return;
        inputNumber(parseInt(btn.dataset.num, 10));
    });

    document.getElementById("btn-new").addEventListener("click", loadNewPuzzle);
    document.getElementById("btn-solve").addEventListener("click", showSolution);

    loadNewPuzzle();
})();
