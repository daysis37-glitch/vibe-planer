# 여름 학습 플래너

HTML, CSS, JavaScript만으로 만든 개인 학습용 플래너입니다. 하늘색 파스텔톤과 여름 테마를 적용했고, 타이머, 포모도로, 마크다운 노트, 코드 노트, 이미지 갤러리를 제공합니다.

## 주요 기능

- 홈 대시보드
  - 오늘 누적 학습 시간
  - 완료한 포모도로 횟수
  - 작성한 노트 수
  - 등록한 이미지 수
  - 오늘의 목표 저장

- 타이머
  - 일반 타이머
  - 포모도로 타이머
  - 집중 시간, 짧은 휴식, 긴 휴식, 긴 휴식 주기 설정
  - 완료 시 알림 표시

- 마크다운 노트
  - 학습 노트 작성
  - 저장, 수정, 삭제
  - 간단한 마크다운 미리보기
  - 지원 문법: 제목, 목록, 굵게, 인라인 코드, 코드 블록

- 코드 노트
  - 코드 제목 저장
  - 언어 선택: HTML, CSS, JavaScript, Python, 기타
  - 코드 저장, 수정, 삭제
  - 코드 복사 기능

- 이미지 갤러리
  - 이미지 업로드
  - 제목과 설명 저장
  - 카드형 갤러리 표시
  - 이미지 크게 보기
  - 이미지 삭제

## 파일 구조

```text
study-planner/
├── index.html
├── style.css
├── script.js
└── README.md
```

## 실행 방법

1. 네 개의 파일을 같은 폴더에 저장합니다.
2. `index.html` 파일을 브라우저로 엽니다.
3. 별도의 서버 없이 바로 사용할 수 있습니다.

## 데이터 저장 방식

이 앱은 백엔드 서버 없이 브라우저의 `localStorage`에 데이터를 저장합니다.

저장되는 데이터는 다음과 같습니다.

```text
summerPlanner.notes
summerPlanner.codeNotes
summerPlanner.gallery
summerPlanner.stats
summerPlanner.goal
```

브라우저 캐시 또는 사이트 데이터를 삭제하면 저장된 내용도 사라질 수 있습니다.

## 주의사항

이미지는 Base64 형태로 `localStorage`에 저장됩니다. 이미지가 많거나 용량이 큰 경우 브라우저 저장 공간 제한에 걸릴 수 있습니다.

이미지 갤러리를 더 안정적으로 확장하려면 추후 `IndexedDB`를 사용하는 방식으로 개선하는 것이 좋습니다.

## 추천 개선 방향

- Prism.js 또는 highlight.js를 이용한 코드 하이라이트 추가
- marked.js를 이용한 더 정확한 마크다운 렌더링
- IndexedDB를 이용한 이미지 저장 개선
- 학습 기록을 날짜별로 볼 수 있는 캘린더 추가
- 데이터 내보내기 / 가져오기 기능 추가
- GitHub Pages 배포

## GitHub Pages 배포 요약

1. GitHub에 새 저장소를 만듭니다.
2. `index.html`, `style.css`, `script.js`, `README.md`를 업로드합니다.
3. 저장소의 `Settings`로 이동합니다.
4. `Pages` 메뉴를 엽니다.
5. Branch를 `main`, 폴더를 `/root`로 선택합니다.
6. 저장하면 잠시 후 GitHub Pages 주소가 생성됩니다.
