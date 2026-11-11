# Session summary: REQ-007 기관 도입 가능 품질 점검 (2026-11-11)

기존 세션 이어서 작업: https://claude.ai/code/session_01HkC8X7owhz9by4pprTWLLM (같은 저장소, 같은 브랜치 claude/affectionate-ritchie-9so79p). 다른 실행 중 세션·열린 PR 없음을 확인(열린 PR 0건, 다른 세션은 모두 IDLE).

## 현황 확인
- 원격 main = **034c79f**(2026-11-10 21:22 KST). 다른 봇이 말한 해시는 **실제로 있음**: 게임(키 사냥·한글 비)과 TOPIK Writing 병합 포함. 이 해시의 Vercel 상태 success·CI success는 확인, **라이브 화면은 이 환경에서 접속이 막혀 미확인**(curl 403, 09:57 KST).
- 11/10 점검(5324184)과의 차이는 docs/institution_capability_ledger.md 마지막 절.

## 한 일
- **내 글 한 흐름**(#/mytext): 붙여넣기(NFC·문장 분리) → 따라 치기 → 듣기(기기 안 음성, 속도 3단) → 받아쓰기(제출 후 원문·글자 차이·틀린 단어 재연습) → 따라 말하기(기기 안 위스퍼, 인식 일치율. 발음 점수 아님). 번역·업로드 없음.
- 타/분 표기, 반 평균·"나 vs 반 평균", 교사 명단 CSV(이메일 없음), 개인정보 초안(#/privacy), 시작 안내(#/start), 마이크 Permissions-Policy.
- 4칸 능력 장부: docs/institution_capability_ledger.md (/workspace는 이 환경에 없어 복사하지 못함).

## 테스트 결과
- npm test: **90 passed (10 files)**, npx tsc --noEmit 통과, npm run build 통과.
- 헤드리스(합성 문장만): 내 글 전 단계와 오류(마이크 거부, 모델 로드 실패, 오프라인, 한국어 음성 없음), 전 경로 16개와 23유닛×전 단계 스윕 → 문제 없음·콘솔 오류 없음·390px 가로 스크롤 없음.
- **미검증**: 라이브, 실제 IME·실폰·실마이크, 위스퍼 정확도, TTS 음질, 반 서버, 에뮬레이터 테스트(이번 세션 미실행).

## CI · 배포
- PR: https://github.com/alt5713/hangul-school/pull/7 (CI 결과와 병합 여부는 PR 화면). Vercel Preview: https://hangul-school-git-claude-affectionate-ritchie-9so79p-alt5713.vercel.app
- 규칙·함수·환경변수·DNS·키 변경 없음(정적 프론트와 문서뿐). 병합은 CI가 초록일 때만, 배포 후 HTTP 확인은 이 환경에서 불가.

## 남은 일
- 소유자: 라이브 확인 체크리스트(장부 끝), 이 환경 허용 호스트에 hangul-school.vercel.app 추가(원하면), 반 서버 연결, 법무 검토.
- 개발: 교사 자료 배정·과제, 회차 기록·추이(서버), 계정 삭제, 다국어 UI, CSP.

## Open questions
- 라이브 검증을 이 환경에서 하려면 허용 호스트에 hangul-school.vercel.app, kpop.kstarroad.com을 추가해도 될까요?
- 다른 세션의 보안 점검(XP 조작, 반 코드 무차별 대입)은 원문을 못 봐서 재확인하지 않았어요. 반 서버 배포 전에 별도 점검이 필요한가요?
- 디자인센터 시안이 오면 #/start와 홈 구성을 어디까지 바꿀지.

---
## 이전 기록
# Session summary: CI + course MVP close-out (PR #1)

PR: https://github.com/alt5713/hangul-school/pull/1 (not merged, not draft). Branch: `claude/affectionate-ritchie-9so79p`.

## What was done
- **CI**: `.github/workflows/ci.yml` runs `npm ci`, `npm test`, `npx tsc --noEmit`, `npm run build` (Node 20) on push and pull_request. Emulator tests (`test:rules`, `test:e2e`) stay local (need Java/Firebase tools).
- **Course flow was already wired** (4 levels, 23 units, Learn → Build → Find keys → Type → Quiz → Unit test, unlock on unit-test pass). Verified, not rebuilt. XP/combo/streak/best speed stay in localStorage.
- **Error paths** (EN/KO, existing styles only): offline banner; "progress could not be saved" banner when localStorage fails (`src/lib/health.ts`); corrupt/invalid saved progress falls back to empty; unknown route shows a 404 page; error boundary around each page (`src/components/Notices.tsx`). The class-send failure message already existed.
- **Tests**: new `tests/flow.test.ts` (6 tests): step order for all units, every practice step has items, exact typed text completes every item, all 23 units walk through and unlock in order, failed test does not unlock, storage failure/corrupt data.
- README: new "CI and error handling" section.
- No new Firebase project, rules, keys, deploys or visual system were added.

## Test results (local)
- `npm test`: 40 passed (5 files). `npx tsc --noEmit`: OK. `npm run build`: OK.
- Headless Chromium (390px) on `vite preview`: unit 1 all 7 steps driven (typing steps scored 100% by filling the input directly; quiz answered with first option, so it did not pass, as expected), unit 2 not locked after unit 1 test pass, `#/nope` shows 404, offline banner appears when the network goes offline, no horizontal scroll. Only console error was the Google/jsDelivr font fetch blocked by the sandbox proxy.

## CI status
CI run on `9a63052` (all code changes): push and pull_request runs both **completed: success** (test, tsc, build). Later commits only add this summary file; their runs were still in progress when this was written.

## Unverified
- Real OS Korean IME (inputs were set directly), physical phones/tablets, real TTS, real screen readers, live translation API, a real Firebase project.

## Remaining
- Teacher dashboard beyond the class page, translation proxy, owner Firebase project setup/deploy (README Classroom section), privacy policy/consent.

## Open questions
- Should CI also run the emulator tests (needs Java + firebase-tools in the runner)?
- Is the `npm ci` time (firebase-tools in devDependencies) acceptable, or should it move to a separate optional job?
- Production translation backend, UI languages for the first pilot, guardian consent for server-side records (unchanged from before).
