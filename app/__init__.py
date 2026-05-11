"""
Flask 진입점.

라우트:
    GET  /                  - 스도쿠 게임 페이지
    POST /api/new           - 새 퍼즐 생성 (난이도 선택)
    POST /api/check         - 보드 검증
"""

from flask import Flask, jsonify, render_template, request

from app.sudoku import SUPPORTED_SIZES, generate_puzzle, is_board_complete


def create_app() -> Flask:
    app = Flask(__name__)

    @app.route("/")
    def index():
        return render_template("index.html")

    @app.route("/api/new", methods=["POST"])
    def api_new():
        data = request.get_json(silent=True) or {}
        difficulty = data.get("difficulty", "easy")
        try:
            size = int(data.get("size", 9))
        except (TypeError, ValueError):
            size = 9
        if size not in SUPPORTED_SIZES:
            size = 9
        puzzle, solution = generate_puzzle(difficulty, size)
        return jsonify({
            "puzzle": puzzle,
            "solution": solution,
            "difficulty": difficulty,
            "size": size,
        })

    @app.route("/api/check", methods=["POST"])
    def api_check():
        data = request.get_json(silent=True) or {}
        board = data.get("board")

        if not isinstance(board, list) or len(board) not in SUPPORTED_SIZES:
            return jsonify({"valid": False, "complete": False, "error": "invalid board"}), 400

        complete = is_board_complete(board)
        return jsonify({"complete": complete})

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
