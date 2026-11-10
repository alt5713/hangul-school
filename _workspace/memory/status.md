# status

## 진행 상황
- 코스(4레벨·23유닛), 접근성 보완, 타자 레벨(XP·콤보·연속일), K-pop Typing 톤 적용 완료. PR #1 갱신됨. 테스트 40개 통과(npm test).
- 컨텍스트 폴더 구조(AGENTS.md, rules/, workflow/, input/, _workspace/)를 도입함.
- 반 기능(REQ-002) 코드 완료: Cloud Functions, 보안 규칙, 우리 반 페이지. 에뮬레이터에서 규칙 8개·전체 흐름·브라우저 UI 확인. 실서버는 미검증.

- CI(GitHub Actions: test·tsc·build) 추가, 최신 커밋까지 초록. 오프라인·저장 실패·404 안내와 코스 흐름 테스트 추가(REQ-003).

- (2026-11-10) 한글 스쿨이 vercel에 공개됨(hangul-school.vercel.app). 입력기 오류 수정, 발음 음성 파일 구조, 듣고 배우기(Whisper, 기기 안 실행), 타자 팡팡 효과, K-Pop Typing 링크 추가(REQ-004). Firebase 한도 상향 요청 제출(승인 대기).

- (2026-11-10) TOPIK Writing 연습 모드(REQ-005) PR 작성. main 병합은 대표님 확인 후(이번 REQ 한정으로 자동 머지 허락보다 우선).

## 주요 결정과 이유
- 서버는 새 Firebase 프로젝트: 어학원 판매용이라 K-pop 서비스와 계정·규칙을 분리.
- 반 쓰기는 전부 서버 함수: 학생이 자기 XP·순위를 못 바꾸게.
- 타자 레벨은 코스 진도와 분리: 진도가 느려도 타자 실력은 따로 성장을 보이게.

## 다음 할 일
- 듣고 배우기의 실제 인식 정확도 확인(마이크·모델 다운로드는 실기기에서). 음성 파일 생성(TTS 키는 소유자).
- CI에 에뮬레이터 테스트를 넣을지, npm ci 시간(firebase-tools) 줄일지 결정.
- 소유자: 새 Firebase 프로젝트 생성, Email/Anonymous 로그인 활성화, .firebaserc, .env.local, 배포(README Classroom 절).
- 이후: 반 삭제·내보내기, 비밀번호 재설정, App Check, 개인정보 처리 방침.
