# REQ-005 TOPIK II IBT 쓰기 연습 모드

## Objective(목표)
- 유학생이 TOPIK II IBT 쓰기처럼 키보드로 한글 답안을 쓰는 연습을 할 수 있는 'TOPIK Writing' 모드를 추가한다. 기존 4레벨 23단원과 STARROAD 톤은 유지한다.

## Context(참고자료)
- @rules/한글스쿨_원칙.md, @_workspace/memory/status.md

## Instruction(요청사항) — 말로 받은 요청
- 문항 3유형(빈칸 쓰기, 200~300자 설명문, 600~700자 논술) 각 3개 이상, 직접 작성. 시험 화면 흉내(남은 시간, 글자 수, 맞춤법 끔, 자동 제출), AI 채점 없음, 결과 저장과 CSV 행, 키보드 확인, 영어+한국어 문구와 하단 고지.
- 금지: 기출 원문·가사, 점수 향상·합격 보장 문구, 점수 예측, 로그인·결제·백엔드·외부 API. main 병합은 대표님 확인 후.

## RES (AI 작성)
- 수행 내용: `#/topik` 페이지와 메뉴, 문항 9개(src/data/topikWriting.ts, 차트 숫자는 예시 데이터), 글자 수·시간·타수·키보드 확인·CSV 로직(src/lib/topik.ts), 결과 저장(storage.ts) 및 My Class 표·CSV에 topik_writing 행과 열(mode,item_id,chars,cpm,met_target) 추가.
- 주요 판단: 글자 수는 줄바꿈 제외, 공백 포함을 목표 범위 기준으로 함. 빈칸 문항은 두 칸 모두 5자 이상이면 '충족'. 기존 CSV 열 순서는 유지하고 끝에 열만 추가(기존 행은 mode=lesson). 키보드 확인은 건너뛰기 가능(한글 입력기가 없는 기기 대비).
- 결과물 위치: src/pages/TopikPage.tsx, src/lib/topik.ts, src/data/topikWriting.ts, tests/topik.test.ts, README TOPIK Writing 절
- 테스트: npm test 61개, tsc, build 통과. 헤드리스(390px, 1280px): 문항 선택 → 키보드 확인(틀림=빨강/맞음=파랑) → 시험 → 시간 종료 자동 제출(브라우저 시계 앞당김) → 결과 → CSV 다운로드 행 확인, 가로 스크롤 없음.
- 남은 일: 실제 한글 입력기로 긴 글 입력, 문항 추가, 대표님 확인 후 main 병합.
- 미검증: 실제 휴대폰·IME에서 긴 글쓰기, 문항 난이도와 실제 시험 형식과의 차이(참고용), 학습자 반응.
