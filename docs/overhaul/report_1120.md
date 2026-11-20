# 한글스쿨 전면 개편 보고서 — 2026-11-20 (REQ-016)

브랜치 `claude/overhaul-1120` (main 2f51f87 에서 시작). main 머지, 라이브 배포, 규칙·함수 배포는 하지 않았다.

## 1. 목표

대표님 지시(2026-11-20 09:42–09:46 KST): 대학 어학당에 제안할 **한글 타자 연습 도구**로 다시 만든다. 자모·글자 원리와 코스는 빼고, 손·손가락별 자리 연습 → 낱말 → 짧은 글 → 긴 글 → 타자 게임, 타수·정확도 기록. 강사 반(진도·기록 보기)을 유료 후보로 강화하고 타자 연습은 무료, 결제는 붙이지 않고 자리만 표시. 한컴타자연습은 구조·흐름만 벤치마킹. 첫 화면·자리 연습 흐름은 마인드렌즈 설문 체험의 단계식 감각 참고.

## 2. 변경

문서: `docs/benchmark/hancom_typing_1120.md`, `docs/overhaul/plan_1120.md`, `docs/overhaul/rules_change_1120.md`, `docs/overhaul/product_rules_proposal_1120.md`, 이 보고서, `docs/overhaul/screens/`(51장), `workflow/2026-11-20_REQ-016_타자연습_전면개편.md`, `docs/signals/*`.

### 새로 만든 것
- `src/lib/fingers.ts` — 키 → 손·손가락 표(한 곳). Shift 는 반대 손 새끼.
- `src/data/stages.ts` — 자리 연습 16단계(기본자리 6 · 윗줄 4 · 아랫줄 2 · Shift 2 · 전체 2), 단계별 통과 기준, 판마다 섞이는 키 순서(같은 키 3연속 없음).
- `src/data/texts.ts` — 직접 쓴 낱말 3묶음·짧은 글 3묶음·긴 글 4편, 묶음마다 출처·작성일.
- `src/lib/drill.ts` — 자리 연습 진도(`hs.drill.v1`), 강사 기기 "모든 단계 열기"(`hs.settings.v1`).
- 화면: `pages/DrillPage.tsx`(목록·단계, `n/16` 막대·안내 카드·결과 한 줄), `pages/TextPracticePage.tsx`, `pages/RecordsPage.tsx`, `pages/StartPage.tsx`(어학당 안내, 무료/Pro), 새 `pages/Home.tsx`, 새 `pages/ClassPage.tsx`(강사 대시보드·학생 보기, 옛 ClassroomPage 를 바탕으로), `components/WordBalloons.tsx`, `components/ProBadge.tsx`.
- `components/Keyboard.tsx` — 손가락 색, 양쪽 Shift, 기본자리 표시, 다음 키의 손·손가락 글, 손 그림.
- 테스트: `tests/stages.test.ts`, `texts.test.ts`, `fingers.test.ts`, `ranking.test.ts`(지운 mytext.test 안의 반 평균·명단 CSV 테스트를 옮김).

### 고친 것
- `Practice`/`PracticeRunner`: 정확도를 "틀린 구간 수" → **틀리게 친 자모 수** 기준으로(지시 정의), 키별 맞음/틀림 수집(손가락 통계), 다음 항목 미리 보기, 결과 한 줄과 단계 통과 판정, 반 보고에 `mode`·`stageId`·손가락 수 추가.
- `score.ts`(정의 주석), `storage.ts`(`cpm`·`mode` 필드, 옛 행 타수 재계산, CSV 열 변경), `award.ts`·`LevelCard`(최고 타수를 타/분으로), `game.ts`(배지: 유닛 → 단계, 연습 키 통계 합치기), `KeySprint`(유닛 대신 줄 단위 키, 손가락 이름), `rain.ts`(로마자 필드 삭제), `ranking.ts`(새 필드, 타수 정렬, CSV 열 추가), `classApi.ts`(손가락 묶음, 0.01초 단위 시간 전송), `Layout`(내비 6개, 비제휴 문구), `Notices`(음성 경고 삭제, 옛 경로 안내), `PrivacyPage`, `KeyboardPage`, `App.tsx`(경로), `i18n*`(필요 없는 키 정리, ja/zh 347개), `firebase.json`(마이크 끔, CSP 에서 지운 기능의 출처 삭제), `vite.config.ts`(worker 설정 삭제), `package.json`(`@huggingface/transformers` 삭제), README.
- 서버 `functions/src/logic.ts`·`index.ts`: 선택 필드 검증, 서버 타수 재계산, 단계 통과 재판정, member 필드 **추가만**. `rules-tests/e2e.test.ts` 에 새 필드 흐름 추가. firestore.rules·indexes 변경 없음.
- 추가 지시(2026-11-20): 앞 단계 키가 섞이는 14개 단계 제목 아래에 "↺ 앞 단계 복습 포함 / Includes review of earlier stages"(ja·zh 포함) 표시. 낱말만 쓰는 a2 는 복습 키가 데이터에만 있고 실제로는 섞이지 않아 `review: []` 로 정리해 표시하지 않음.
- 게임: "한글 비"를 **"낱말 풍선"**으로(이름·그림·방향 변경, 벤치마크 4-1).

### 지운 파일 (기능과 이유는 plan §8)
- 화면: `BuildPage`, `ClassroomPage`(→ 새 ClassPage), `CoursePage`, `ForClassesPage`(→ StartPage), `LettersPage`, `ListenPage`, `MinePage`, `MyTextPage`, `StepPage`, `SyllabusPage`, `TopikPage`, `UnitPage`
- 컴포넌트: `Builder`, `LearnStep`, `Quiz`, `HangulRain`(→ WordBalloons 로 이름 바꿈)
- lib·데이터: `curriculum`, `topikWriting`, `audioTexts`, `mytext`, `progress`, `romanize`, `speak`, `stt`, `stt.worker`, `topik`, `translate`, 옛 `gamePools`(새로 씀), `scripts/gen-audio.ts`
- 지운 테스트: `tests/audio.test.ts`, `curriculum.test.ts`, `mytext.test.ts`(반 평균·CSV 부분은 ranking.test 로 옮김), `stt.test.ts`, `topik.test.ts`. 남은 테스트 안에서 지운 부분: lib.test 의 로마자·코스 진도, flow.test 의 23유닛 흐름, jamo.test 의 조립·번역 도우미, game.test 의 유닛별 게임 단어, trial.test·i18n.test 의 코스 참조(→ 단계로 바꿈).

## 3. 검증

| 명령 | 결과 |
| --- | --- |
| `npm test` | 12 파일, **100개 통과** |
| `npx tsc --noEmit` | 통과 |
| `npm run build` | 통과 (firebase SDK 청크 500kB 경고는 원래 있던 것, 반 화면에서만 지연 로드) |
| `npm run test:rules` | 8개 통과 (Firestore 에뮬레이터, demo-hangul-school) |
| `npm run test:e2e` | 1개 통과 (Auth·Functions·Firestore 에뮬레이터, 새 필드·옛 클라이언트 형식 포함) |
| GitHub CI (이 브랜치) | 처음 두 푸시(문서만, 옛 의존성 그대로)는 `npm ci` 실패: `onnxruntime-node`(@huggingface/transformers 의 의존성)가 GPU 바이너리를 내려받다 404. 의존성을 지운 뒤 푸시부터 성공 |

브라우저(Playwright, Chromium, 1280×800·390×844):
- 샘플 모드(`vite preview`, VITE_FIREBASE_* 없음): 첫 화면 → 자리 h1(오타 1개 넣음: 24/25 = 정확도 96%, 통과) → h2~h6 통과 → 윗줄 t1 → 자리 목록 → 낱말 w1 → 짧은 글 s1 → 긴 글 l1(출처·작성일 표시 확인) → 게임 목록 → 낱말 풍선 한 판(15/15) → 키 사냥(물리 키 12개, 정확도 100%) → 내 기록 → 반 미리보기(예시 데이터) → 어학당 안내 → 자판표 → 옛 경로 `#/topik` 안내 → EN·JA 전환("Continue: stage 8" / "続きから: ステージ8").
- 첫 키 안내: "오른손 검지 · J"(h1 의 ㅓ), t1 "왼손 검지 · R".
- 390px: 46개 화면에서 가로 스크롤 없음. 콘솔 오류는 글꼴 CDN 접속 차단 2건(이 환경 네트워크)뿐.
- 에뮬레이터 모드(VITE_USE_EMULATORS=1, demo 프로젝트): 강사(1280, 이메일 가입) 반 만들기 → 다른 컨텍스트의 학생(390, 게스트) 소문자 코드로 가입 → h1 한 판(학생 화면 294.7타/분, 96%, "우리 반에 기록을 보냈어요") → 강사 대시보드에 실시간으로 "Mina · 1/16 검지: ㄹ ㅓ · 294.5 · 96% · 오늘" → 학생 반 화면 "내 단계 1/16".
- 확인 중 고친 것: 반에 보낼 때 시간을 초 단위로 반올림해 서버 타수(288)가 화면(295.1)과 달랐다 → 0.01초로 보내도록 고침(차이 0.2 이내). 통과 직후 단계 막대가 갱신되지 않던 것 고침. 문장 하나에 겹받침(많이)이 있어 난이도 규칙 위반 → 문장 교체. 새 키가 하나뿐인 단계(h4)에서 같은 키 3연속이 생기던 생성기 → 비율 50%와 배치 알고리즘으로 고침.
- 스크린샷: `docs/overhaul/screens/` (`1280_*`, `390_*` 샘플 모드, `emu_*` 에뮬레이터). 용량 때문에 절반 크기·128색으로 줄임.

**미검증**
- 실제 한글 IME(Windows·macOS 입력기) 입력. 브라우저 확인은 두벌식 키 이벤트 + 조합된 문자열(테스트용 조합기)로 대신했다.
- 실기기(휴대폰·태블릿), 스크린리더.
- 실서버(asia-northeast3) 함수·라이브 member 문서 갱신. 미리보기 채널 배포(아래).
- 한컴타자연습 원문 페이지(DNS 차단, 검색 스니펫만 근거).
- ja/zh 문구(원어민 검수 전).
- 효과음 실제 소리.

## 4. 판단 근거 (측정 / 추론 / 추측)

| 판단 | 근거 종류 |
| --- | --- |
| 자리 연습 순서(기본자리 → 윗줄 → 아랫줄 → Shift → 전체, 손가락별) | 추론: 두벌식 표준 손가락 배치 + 한컴 8구역 구성(스니펫) |
| 통과 기준 40~60타/분, 정확도 85~90% | 추론(측정 아님). 실제 학습자 데이터로 조정 필요 |
| "한글 비" → "낱말 풍선" 개명 | 추론: 산성비와 이름의 "비"·비 콘셉트가 겹침(스니펫), 그림 겹침은 미검증이라 안전하게 변경 |
| 정확도 정의 변경(틀리게 친 자모 수) | 지시 정의 그대로. 브라우저에서 24/25 = 96% 측정 |
| 서버·화면 타수 일치 | 측정: 에뮬레이터에서 294.7 vs 294.5 |
| 규칙·색인 변경 불필요 | 측정: 규칙 테스트 8개·e2e 통과, 새 필드는 같은 문서 |
| 기존 라이브 데이터 호환 | 측정(에뮬레이터: 옛 형식 판, 새 필드 없는 학생) + 추론(실서버 미검증) |
| 무료/Pro 후보 구분 | 추측·추론: 시장 가격·수요 근거 없음. 대표님 결정 사항 |
| 내 글(MyText) 삭제 | 추론: 듣기·말하기·TTS 에 묶여 있어 강사 지정 글은 반 데이터로 새로 설계하는 편이 맞음 |

## 5. 남은 일 (대표님 결정·사람 작업)

1. **유료 기능 범위**: Pro 후보 5개(학생별 손가락 약점, 여러 반, 반 CSV, 강사 지정 글, 주간 리포트) 중 무엇을 유료로 할지, 무료 강사 기능 범위(반 1개? 학생 수?). 가격은 출처가 없어 적지 않음(plan §7).
2. **반 서버 변경 승인**: `docs/overhaul/rules_change_1120.md` — functions 먼저, 그다음 hosting. 규칙·색인은 배포 불필요.
3. **원칙 변경**: `docs/overhaul/product_rules_proposal_1120.md` 를 rules/·AGENTS.md 에 반영할지.
4. **미리보기 배포**: 이 세션에 Firebase 인증이 없어 못 함. 명령은 `docs/signals/preview-deploy.error`. 미리보기 채널 도메인은 Auth 승인 도메인이 아니어서 Google 로그인이 안 될 수 있으므로 샘플 모드로 둠.
5. **ja/zh 원어민 검수**: `src/lib/i18n.ja.ts`, `i18n.zh.ts`(AI 초안 347개).
6. **연습 글 사람 검수**: `src/data/texts.ts` 의 문장(AI 초안). 한국어 교원 검토 권장.
7. **통과 기준 조정**: 실제 어학당 학습자 몇 명으로 h1~a2 기준(타수·정확도) 확인.
8. **한컴 벤치마크 원문 대조**: 허용 호스트에 support.hancom.com·hancom.com 추가 후 확인.
9. **정리 후보**: `vercel.json`, `docs/VERCEL_DEPLOY.md`(11/11 Firebase 로 이전한 흔적, 이번엔 지우지 않음). 브라우저에 남는 옛 localStorage 키 6개(지우지 않고 읽지 않음).
10. 실제 한글 IME·실기기·스크린리더 확인.
11. **주의: 지금 main 도 같은 이유(`onnxruntime-node` 다운로드 404)로 CI·deploy 워크플로의 `npm ci` 가 실패할 가능성이 높음**(이 브랜치 첫 두 실행에서 측정, main 자체는 실행하지 않음). 이 PR 을 머지하면 해결됨. 머지 전에 급히 라이브를 다시 배포해야 하면 같은 문제가 남.
12. 기존 반 데이터가 라이브에 있다면, 배포 후 강사 대시보드에서 옛 학생은 "–" 로 보이다가 다음 연습부터 채워짐을 강사에게 안내.
