# sudoku-web

Flask 기반 9x9 스도쿠 웹 게임.

## 기능

- 난이도 선택 (Easy / Medium / Hard) - 빈 칸 35 / 45 / 55개
- 백트래킹 알고리즘으로 매번 새로운 퍼즐 생성
- 셀 선택 시 같은 숫자 하이라이트, 규칙 위반 시 빨강 표시
- 키보드 입력 (숫자 1-9, 화살표, Backspace) 및 숫자 패드
- 정답 확인 / 정답 보기

## 실행

```bash
pip install -r requirements.txt
python run.py
```

`http://localhost:5000` 접속.

## 테스트

```bash
pytest -v
```

## 프로젝트 구조

```
sudoku-web/
├── app/
│   ├── __init__.py        # Flask 앱 팩토리 + 라우트
│   ├── sudoku.py          # 보드 생성/검증 로직
│   ├── templates/
│   │   └── index.html
│   └── static/
│       ├── css/style.css
│       └── js/sudoku.js
├── tests/
│   ├── test_sudoku.py
│   └── test_api.py
├── requirements.txt
└── run.py
```

## API

| Method | Path | 설명 |
|--------|------|------|
| `GET`  | `/`            | 게임 페이지 |
| `POST` | `/api/new`     | 새 퍼즐 생성 (`{"difficulty": "easy|medium|hard"}`) |
| `POST` | `/api/check`   | 보드 검증 (`{"board": [[...], ...]}`) |
