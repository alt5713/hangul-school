# status

## 진행 상황
- 코스(4레벨·23유닛), 접근성 보완, 타자 레벨(XP·콤보·연속일), K-pop Typing 톤 적용 완료. PR #1 갱신됨. 테스트 40개 통과(npm test).
- 컨텍스트 폴더 구조(AGENTS.md, rules/, workflow/, input/, _workspace/)를 도입함.
- 반 기능(REQ-002) 코드 완료: Cloud Functions, 보안 규칙, 우리 반 페이지. 에뮬레이터에서 규칙 8개·전체 흐름·브라우저 UI 확인. 실서버는 미검증.

- CI(GitHub Actions: test·tsc·build) 추가, 최신 커밋까지 초록. 오프라인·저장 실패·404 안내와 코스 흐름 테스트 추가(REQ-003).

- (2026-11-10) 한글 스쿨이 vercel에 공개됨(hangul-school.vercel.app). 입력기 오류 수정, 발음 음성 파일 구조, 듣고 배우기(Whisper, 기기 안 실행), 타자 팡팡 효과, K-Pop Typing 링크 추가(REQ-004). Firebase 한도 상향 요청 제출(승인 대기).
- (2026-11-11) 보안 보강(REQ-005): 순위 조작 방지(제출 간격·하루 XP 상한 6,000), 반 코드 안전 생성·틀린 코드 제한, Permissions-Policy·CSP(Report-Only), firebase 13·functions 의존성 갱신. 테스트·에뮬레이터 통과, 실서버 미검증.

## 주요 결정과 이유
- 서버는 새 Firebase 프로젝트: 어학원 판매용이라 K-pop 서비스와 계정·규칙을 분리.
- 반 쓰기는 전부 서버 함수: 학생이 자기 XP·순위를 못 바꾸게.
- 타자 레벨은 코스 진도와 분리: 진도가 느려도 타자 실력은 따로 성장을 보이게.
- CSP는 Report-Only로 시작: 모델 다운로드·번역·Firebase를 실브라우저에서 확인한 뒤 강제.
- transformers.js 4 업그레이드 보류: sharp 경고는 Node 전용, 음성 인식은 실기기 확인이 필요.

## 다음 할 일
- 듣고 배우기의 실제 인식 정확도 확인(마이크·모델 다운로드는 실기기에서). 음성 파일 생성(TTS 키는 소유자).
- CI에 에뮬레이터 테스트를 넣을지, npm ci 시간(firebase-tools) 줄일지 결정.
- 소유자: 새 Firebase 프로젝트 생성, Email/Anonymous 로그인 활성화, .firebaserc, .env.local, 배포(README Classroom 절).
- 소유자: App Check 활성화 후 함수에 enforceAppCheck, 실서버에서 CSP 보고 확인 후 강제.
- 이후: 반 삭제·학생 내보내기·코드 재발급, 비밀번호 재설정, 번역 외부 전송 고지·개인정보 처리 방침.
