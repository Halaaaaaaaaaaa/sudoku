# sudoku-web

Flask 기반 스도쿠 웹 게임. 9x9과 16x16 두 가지 크기를 지원한다.

## 기능

- **두 가지 크기**
  - 9x9 (3x3 박스, 기호 1~9)
  - 16x16 (4x4 박스, 기호 1~9 + A~G)
- **난이도 3단계**
  - 9x9: 빈 칸 35 / 45 / 55개 (Easy / Medium / Hard)
  - 16x16: 빈 칸 80 / 120 / 160개
- **퍼즐 생성** — 라틴 사각형 기본 패턴에 행/열/밴드/스택 셔플과 숫자 재라벨링을 적용해 9x9·16x16 모두 즉시 생성
- **셀 강조**
  - 선택한 셀: 진한 파랑 + 흰 글씨
  - 같은 행·열의 다른 셀: 옅은 강조
  - 같은 값을 가진 셀: 노란 배경 + 진한 글씨
  - 규칙 위반(같은 행/열/박스 중복): 빨강
- **입력**
  - 키보드 1~9 (그리고 16x16에서는 a~g, 대소문자 모두 허용 — 보드에는 항상 대문자 A~G로 표시)
  - 화살표 키로 셀 이동, Backspace · Delete · 0으로 지우기
  - 하단 숫자/알파벳 패드 클릭 (16x16은 1행 1~9, 2행 A~G + 지우기, 보드에 N번 모두 채워진 값의 버튼은 사라짐)
- **자동 정답 확인** — 모든 칸이 채워지면 자동으로 `/api/check` 호출
- **경과 시간 타이머** — 첫 입력 시점부터 카운트, 정답 완성 시 멈추며 초록색으로 강조
- **정답 보기** 버튼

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
│   ├── sudoku.py          # 보드 생성/검증 로직 (9 / 16 지원)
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
| `POST` | `/api/new`     | 새 퍼즐 생성 (`{"difficulty": "easy|medium|hard", "size": 9|16}`) |
| `POST` | `/api/check`   | 보드 검증 (`{"board": [[...], ...]}`, 9x9 또는 16x16) |

`/api/new` 응답은 `{"puzzle": [[...]], "solution": [[...]], "difficulty": "...", "size": 9|16}` 형식. 16x16에서도 보드 값은 모두 정수(1~16)이며, 10~16을 A~G로 표시하는 것은 클라이언트 담당.
