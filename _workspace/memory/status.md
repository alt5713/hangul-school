# status

## 진행 상황
- (2026-12-05) REQ-023: SEO(REQ-017)는 이미 main·라이브 반영 확인, 고칠 것 없음. 어학당 파일럿 연락 초안 output/어학당_파일럿_연락_초안_v01.md (정보통신망법 제50조 때문에 동의 요청 먼저). 발송 전.
- (2026-12-05) REQ-022: 기관용 Pro 이용권 테스트 결제(토스·PayPal 샌드박스, 1회 30일/1년, 가격 제안). 서버가 가격 결정·승인 확인·한 번만 반영, entitlements/orders 함수만 쓰기, 잠금 스위치 PRO_ENFORCE 기본 꺼짐. 브랜치 claude/pro-payments-1205, 테스트 130·rules 11·e2e 2·tsc·빌드 통과, 브라우저 17항목 확인. 머지·배포·키 등록 전. 실제 결제창·샌드박스 승인 미검증.
- (2026-12-03) REQ-021: GA4 이용 통계(해외 사용 확인용). 동의 띠에서 허용한 방문자만 수집, VITE_GA_MEASUREMENT_ID 가 있을 때만 켜짐. 브랜치 claude/stoic-fermat-r9l3rc, 테스트 117·tsc·빌드 통과, 머지·배포 전. 실제 GA4 수신 미검증.
- (2026-12-01) REQ-020: 체험 링크(?trial=, "체험 모드" 띠) 제거. REQ-019 낯설고 예쁜 우리말 40낱말은 11-30 main 머지(PR #19)·hosting 배포 완료.
- (2026-11-30) REQ-019: 글 연습에 "낯설고 예쁜 우리말" 코너(#/beautiful, 40낱말 4묶음, 뜻풀이·예문 직접 작성, 낱말 → 예문 타자). 브랜치 claude/overhaul-1120(main 1ff07f1에서 다시 시작). 뜻풀이·예문 교원 검수 전.
- (2026-11-22) REQ-017 검색·AI검색 공개 정보 보강(main 머지·라이브 반영 확인 2026-12-05): canonical·og·JSON-LD·정적 소개(Quick answer·FAQ)·robots·sitemap·llms.txt·teachers.html·og-image. 앱 동작 변경 없음. 테스트 101·tsc·빌드 통과, 배포 전(대표님 승인 대기).
- (2026-11-20) REQ-016 전면 개편: 어학당용 한글 타자 연습 도구로 다시 만듦(브랜치 claude/overhaul-1120, main 대상 Draft PR). 코스(4레벨·23유닛)·글자·퀴즈·듣기·번역·TOPIK·내 글 삭제. 자리 연습 16단계(손가락별, 통과 기준) → 낱말 → 짧은 글 → 긴 글 → 게임(키 사냥, 낱말 풍선). 타수 = 분당 맞게 친 자모, 정확도 = 맞게 친 자모 ÷ 친 자모. 강사 대시보드(학생별 단계·최근/최고 타수·정확도·마지막 연습·약한 손가락), Pro(준비 중) 표시만.
- 테스트: npm test 100, test:rules 8, test:e2e 1 통과. Playwright 샘플·에뮬레이터 모드 확인. 실제 IME·실기기·실서버 미검증.
- 라이브(main 2f51f87, 11-16 배포)는 아직 옛 코스 버전. 머지·배포·함수 배포는 대표님 승인 대기.
- 이전: 반 기능(Firebase, 서울 리전), 보안 보강, Google 로그인, 체험 링크, 효과음, UI 4개 언어(ja·zh AI 초안).

## 주요 결정과 이유
- GA4는 동의 후 수집(대표님 2026-12-03 선택): EU 등 해외 방문자 쿠키 동의 때문. 숫자는 실제보다 적게 나옴. Firebase Analytics SDK 대신 gtag.js(의존성·첫 화면 용량 안 늘림).
- 코스 대신 타자 전용(대표님 2026-11-20 직접 지시): 어학당이 한글은 이미 가르침. rules/ 1번과 AGENTS.md 코스 문장은 사람 영역이라 docs/overhaul/product_rules_proposal_1120.md 에 제안으로만 둠.
- 손·손가락 표는 src/lib/fingers.ts 한 곳. 단계 통과 기준표는 src/data/stages.ts, 서버 STAGE_PASS 와 테스트로 맞춤. 서버가 타수를 다시 계산하고 단계 통과를 다시 판정.
- 반 데이터는 필드 추가만(기존 필드 삭제·이름 변경 금지). 규칙·색인 변경 없음. 적용 순서: functions → hosting (docs/overhaul/rules_change_1120.md).
- "한글 비" → "낱말 풍선": 한컴 산성비와 이름·콘셉트 겹침 회피.
- 타자 연습 무료, 강사·기관 관리 기능을 Pro 이용권으로(REQ-022, 2026-12-05 대표님 "묻지 말고 진행"): 1회 이용권(자동갱신 없음), 가격은 AI 제안이라 확정 필요, 잠금은 스위치로 기본 꺼짐(미리보기 무료 약속 유지).
- 옛 localStorage 키(hs.progress.v1 등)는 지우지 않고 읽지 않음.
- 반 쓰기는 전부 서버 함수, 서버 리전 서울, 강사 스위치 hs.settings.v1 유지. 체험 링크(hs.trial.v1)는 2026-12-01 제거.

## 다음 할 일
- 대표님(REQ-023): Search Console sitemap 제출, 네이버 서치어드바이저·Bing 등록, 데모 영상, 어학당 동의 요청 후 메일 발송.
- 대표님(REQ-022): Pro 가격·범위 확정, 토스 테스트 키·PayPal 샌드박스 발급 → functions 시크릿 3개 등록(안 하면 functions 배포 멈춤) + Variables VITE_TOSS_CLIENT_KEY·VITE_PAYPAL_ENABLED, docs/legal 빈칸 채우기, PR 검토·머지.
- 대표님: GitHub Actions Variables 에 VITE_GA_MEASUREMENT_ID(G-...) 등록 → REQ-021 머지 → hosting 배포 → GA4 실시간 보고서 확인.
- 대표님: 유료 기능 범위 결정, rules_change_1120 승인, 원칙 제안 반영, PR 검토·머지, 배포(functions 먼저).
- 미리보기 배포: Firebase 인증이 있는 환경에서 docs/signals/preview-deploy.error 의 명령 실행.
- ja/zh 원어민 검수, 연습 글(src/data/texts.ts) 한국어 교원 검수, 통과 기준을 실제 학습자로 조정.
- 한컴 원문 대조(허용 호스트 추가 필요), vercel.json·docs/VERCEL_DEPLOY.md 정리 여부.
- 실제 한글 IME·실기기·스크린리더 확인. App Check, CSP 강제 전환, 반 삭제·학생 내보내기·코드 재발급.
