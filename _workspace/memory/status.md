# status

## 진행 상황
- 코스(4레벨·23유닛), 접근성 보완, 타자 레벨(XP·콤보·연속일), K-pop Typing 톤 적용 완료. PR #1 갱신됨. 테스트 40개 통과(npm test).
- 컨텍스트 폴더 구조(AGENTS.md, rules/, workflow/, input/, _workspace/)를 도입함.
- 반 기능(REQ-002) 코드 완료: Cloud Functions, 보안 규칙, 우리 반 페이지. 에뮬레이터에서 규칙 8개·전체 흐름·브라우저 UI 확인. 실서버는 미검증.

- CI(GitHub Actions: test·tsc·build) 추가, 최신 커밋까지 초록. 오프라인·저장 실패·404 안내와 코스 흐름 테스트 추가(REQ-003).

- (2026-11-10) 한글 스쿨이 vercel에 공개됨(hangul-school.vercel.app). 입력기 오류 수정, 발음 음성 파일 구조, 듣고 배우기(Whisper, 기기 안 실행), 타자 팡팡 효과, K-Pop Typing 링크 추가(REQ-004). Firebase 한도 상향 요청 제출(승인 대기).

- (2026-11-10) TOPIK Writing 연습 모드(REQ-005)와 게임 층(키 사냥·한글 비·배지·약점 지도, 11-06 브랜치)을 대표님 승인으로 main에 병합(REQ-006). 테스트 78개 통과.

- (2026-11-11) REQ-007: 기관 도입 품질 점검. 내 글 한 흐름(#/mytext), 타/분, 반 평균·교사 명단 CSV(클라이언트), 개인정보 초안, 시작 안내 추가. 능력 장부 docs/institution_capability_ledger.md. 라이브 화면은 이 환경에서 접속이 막혀 미확인.

- (2026-11-11) 보안 보강(REQ-008): 순위 조작 방지(제출 간격·하루 XP 상한 6,000), 반 코드 안전 생성·틀린 코드 제한, Permissions-Policy·CSP(Report-Only), firebase 13·functions 의존성 갱신. 테스트·에뮬레이터 통과, 실서버 미검증.

- (2026-11-11) 소유자가 Firebase 프로젝트 `starroad-hangul-school`을 만들고 Blaze로 전환함(Firestore·Auth·배포는 진행 중). 함수 리전을 서울로 변경(REQ-009). 반 XP 상한 6,000 유지. Google 로그인 추가(REQ-010, 팝업 실동작 미검증). 콘솔: Blaze·예산 알림 ₩10,000·Functions 지출 한도 ₩20,000·Firestore 서울·이메일 로그인 설정 완료, Google·익명 로그인과 승인된 도메인은 진행 중.

- (2026-11-11) 소유자가 배포 허락(구두). 배포는 GitHub Actions 수동 실행(`deploy.yml`)으로 하고 키는 소유자가 GitHub에 직접 넣음. rules 4절 변경 제안: _workspace/drafts/REQ-011/rules_4절_변경_제안.md

- (2026-11-12) REQ-011: 체험 링크(`?trial=코드`)로 모든 유닛 열기. 코드는 `VITE_TRIAL_CODES`, 만료 2026-12-31 KST, 끄기 배너. PR 검수 대기(머지·배포·환경변수 등록은 소유자).

- (2026-11-12) REQ-013: 단어·문장 연습에도 자음·모음 조립식 표시(4글자 이하 전부, 긴 문장은 치는 글자만). PR 검수 대기.
- (2026-11-12) REQ-012: 단계 연습에 합성 타자 효과음과 스피커 토글(`hs.sound.v1`). PR 검수 대기. 실제 소리·실기기 미검증.

- (2026-11-16) REQ-014: 효과음을 모든 타자 화면으로 확대(문서 단위 리스너 + `data-typing-sound`), 소리 토글은 헤더로. PR 검수 대기. 라이브엔 아직 미반영.

- (2026-11-16) REQ-015: UI 언어 일본어·중국어(간체) 1단계(핵심 화면). 번역은 AI 초안, 원어민 검수 전. 2단계(단어 뜻·게임·TOPIK 등)와 번체 여부 미정.

## 주요 결정과 이유
- 서버는 새 Firebase 프로젝트: 어학원 판매용이라 K-pop 서비스와 계정·규칙을 분리.
- 반 쓰기는 전부 서버 함수: 학생이 자기 XP·순위를 못 바꾸게.
- 타자 레벨은 코스 진도와 분리: 진도가 느려도 타자 실력은 따로 성장을 보이게.
- 레벨은 하나만: 게임 XP도 타자 레벨(level.ts, hs.game.v1)에 더한다. 게임 고유 상태(일일 목표·배지·약점)는 hs.arcade.v1. 두 브랜치가 같은 저장 키를 다른 구조로 쓰고 있었기 때문.
- 게임 브랜치의 옛 rules(백엔드 없음·네이비 톤)는 현재 원칙과 충돌해 rules/에 넣지 않고 _workspace/drafts/REQ-006/에 보관.
- 서버 리전은 서울: 한국 학습자 지연 감소, 개인정보 국외 이전 설명이 단순해짐. 함수에 maxInstances 10, 콘솔에 서비스 수준 지출 한도.
- 사이트 호스팅은 Firebase로 통합 검토(Vercel Hobby는 비상업용만 허용, Pro는 월 약 $20).
- CSP는 Report-Only로 시작: 모델 다운로드·번역·Firebase를 실브라우저에서 확인한 뒤 강제.
- transformers.js 4 업그레이드 보류: sharp 경고는 Node 전용, 음성 인식은 실기기 확인이 필요.
- 체험 잠금 해제는 교사 unlockAll과 별도 저장 키(hs.trial.v1): ClassPage가 설정 객체를 덮어써 같은 객체에 두면 서로 지워짐.

## 다음 할 일
- 소유자: 이 작업 환경의 허용 호스트에 hangul-school.vercel.app을 추가하면 라이브 검증이 가능(장부 4번 참고). 개인정보 초안 법무 검토. 반 서버 연결.
- 사람: rules 4절 변경 제안 검토·반영(AI의 main 직접 푸시 허용, 대표님 2026-11-10). 제안: _workspace/drafts/REQ-006/rules_4절_변경_제안.md
- 실제 한글 IME·실기기에서 한글 비·TOPIK 긴 글 입력 확인(미검증).
- 듣고 배우기의 실제 인식 정확도 확인(마이크·모델 다운로드는 실기기에서). 음성 파일 생성(TTS 키는 소유자).
- CI에 에뮬레이터 테스트를 넣을지, npm ci 시간(firebase-tools) 줄일지 결정.
- 소유자: 웹 앱 등록 후 GitHub Variables(VITE_FIREBASE_*)와 Secret(FIREBASE_SERVICE_ACCOUNT) 등록. 그다음 AI가 deploy 워크플로를 실행.
- 소유자: App Check 활성화 후 함수에 enforceAppCheck, 실서버에서 CSP 보고 확인 후 강제.
- 이후: 반 삭제·학생 내보내기·코드 재발급, 비밀번호 재설정.
- 소유자: 체험 링크용 `VITE_TRIAL_CODES`를 GitHub Actions Variables에 등록, PR #11 검수·머지, Deploy to Firebase 수동 실행(라이브 https://starroad-hangul-school.web.app).
