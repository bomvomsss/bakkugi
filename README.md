# bakkugi (바꾸기)

Google Docs 등에서 복사한 글을 **서식 그대로** 붙여넣고, 단어를 찾아 바꾼 뒤, **서식을 유지한 채** 다시 복사하는 웹 도구입니다.

## 기능

- 서식 유지 붙여넣기 (굵게, 색, 제목, 목록, 배경색, 표 등)
- 여러 개의 찾기 → 바꾸기 규칙을 위에서부터 차례로 적용
  - 찾은 곳 노란색 표시, 개수 표시
  - 대소문자 구분 / 단어 단위로만 옵션
  - 바뀐 단어는 원래 단어(첫 글자)의 서식을 그대로 이어받음
- 되돌리기 (최대 50단계)
- 서식 유지하여 복사 (`text/html` + `text/plain`)
- 규칙과 옵션은 브라우저(localStorage)에 저장

## 구조

```
index.html      화면 구조
css/style.css   스타일
js/app.js       찾아 바꾸기 · 복사 로직
```

빌드 과정이 없는 순수 HTML/CSS/JS 프로젝트입니다.

## 실행

`index.html`을 브라우저로 열면 됩니다.

클립보드 복사는 https 또는 localhost에서 가장 잘 동작하므로, 로컬에서는 간단한 서버로 여는 것을 권장합니다.

```bash
npx serve .
```

## 배포 (GitHub Pages)

레포 **Settings → Pages**에서 Source를 `Deploy from a branch`, Branch를 `main` / `(root)`로 설정하면
`https://bomvomsss.github.io/bakkugi/` 에서 열립니다.
