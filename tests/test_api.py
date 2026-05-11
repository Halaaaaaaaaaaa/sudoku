"""Flask 엔드포인트 테스트."""

import pytest

from app import create_app


@pytest.fixture
def client():
    app = create_app()
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_index_page(client):
    """루트 페이지가 정상 응답하는지 확인."""
    res = client.get("/")
    assert res.status_code == 200
    assert b"<title>Sudoku</title>" in res.data


def test_api_new_default(client):
    """난이도 미지정 시 easy 퍼즐을 반환."""
    res = client.post("/api/new", json={})
    assert res.status_code == 200
    data = res.get_json()
    assert "puzzle" in data and "solution" in data
    assert len(data["puzzle"]) == 9
    assert data["difficulty"] == "easy"


@pytest.mark.parametrize("difficulty", ["easy", "medium", "hard"])
def test_api_new_difficulty(client, difficulty):
    res = client.post("/api/new", json={"difficulty": difficulty})
    assert res.status_code == 200
    data = res.get_json()
    assert data["difficulty"] == difficulty


def test_api_check_incomplete(client):
    """빈 보드는 미완성으로 판정."""
    board = [[0] * 9 for _ in range(9)]
    res = client.post("/api/check", json={"board": board})
    assert res.status_code == 200
    assert res.get_json()["complete"] is False


def test_api_check_invalid_input(client):
    """잘못된 형식의 보드는 400을 반환."""
    res = client.post("/api/check", json={"board": "not a board"})
    assert res.status_code == 400
