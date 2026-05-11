"""로컬 개발 서버 실행 진입점."""

from app import app

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
