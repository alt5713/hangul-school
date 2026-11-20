# 반 서버 변경 승인 요청 — 2026-11-20 (REQ-016)

대표님 승인 전에는 아무것도 배포하지 않았다. 이 문서는 저장소에 쓴 변경, 이유, 라이브 데이터 영향, 적용 순서, 되돌리는 법을 정리한다.

## 1. 바뀐 것

| 대상 | 변경 | 배포 필요 |
| --- | --- | --- |
| `functions/src/logic.ts` | `validateRound` 가 **선택 필드** `mode`(drill/words/short/long), `stageId`(16개 단계 id), `fingerKeys`·`fingerMiss`(손가락 id → 0 이상 정수, 틀린 수 ≤ 친 수)를 검사. 서버가 `cpm = jamo×60÷seconds` 를 다시 계산. `MAX_CPM = MAX_SPEED×5 = 750`. `STAGE_PASS` 표(단계별 정확도·타수 기준)로 단계 통과를 서버가 다시 판정. `applyRound` 가 member 에 새 필드를 채움 | functions |
| `functions/src/index.ts` | `submitRound` 가 새 필드를 읽고 쓰며, 응답에 `cpm`, `stageNo`, `passed` 를 더함 | functions |
| `firestore.rules` | **변경 없음** (새 필드는 같은 member 문서 안. 읽기 권한 그대로, 클라이언트 쓰기 금지 그대로) | 없음 |
| `firestore.indexes.json` | **변경 없음** (새 질의 없음) | 없음 |
| `firebase.json` hosting 헤더 | Permissions-Policy `microphone=(self)` → `microphone=()`, CSP(Report-Only)에서 huggingface·mymemory·wasm-unsafe-eval·media/worker 항목 삭제(듣기·번역 기능 삭제에 따름) | hosting 배포 때 같이 적용 |

member 문서에 **추가되는** 필드 (기존 필드는 지우거나 이름을 바꾸지 않음):

| 필드 | 뜻 |
| --- | --- |
| `lastCpm`, `lastAccuracy` | 마지막 판의 타수(서버 계산)·정확도 |
| `bestCpm` | 정확도 85% 이상 판의 최고 타수 |
| `lastMode` | 마지막 판의 연습 종류(옛 클라이언트는 `''`) |
| `stageId`, `stageNo` | 서버가 통과로 판정한 가장 먼 자리 연습 단계(`''`/0 = 없음) |
| `fingerKeys`, `fingerMiss` | 손가락별 누적 키 수·틀린 수 (강사 "약한 손가락", Pro 후보) |

## 2. 이유

- 강사 대시보드에 학생별 현재 단계, 최근 타수·정확도, 최고 타수, 손가락 약점을 보여 주기 위해(대표님 지시: 강사 학생 관리 강화).
- 단계 통과는 학생 기기 값을 믿지 않고 서버가 같은 기준표로 다시 판정(기존 원칙: 순위·기록은 서버 함수로만 쓴다).
- 타수 정의(분당 자모 수)를 화면과 서버에서 같게(테스트 `tests/classLogic.test.ts` 가 `STAGE_PASS`·손가락 id·`cpm` 계산이 앱과 같은지 지킴).

## 3. 기존 라이브 데이터 영향

- 기존 member 문서: 새 필드가 없다. 다음 `submitRound` 때 새 필드가 **처음 채워진다**(`stageNo 0`, `fingerKeys {}` 등 구체 값. Firestore 는 undefined 를 거부하므로 테스트로 확인). XP·레벨·주간 XP·하루 XP 상한·평균 정확도 계산은 **바뀌지 않음**.
- 기존 반·코드·가입 정보·userClasses: 손대지 않음.
- 새 앱 화면은 새 필드가 없는 학생을 "–" 로 보여 주고, 최고 타수는 옛 `bestSpeed`(WPM)×5 로 보여 준다.
- 데이터 이전(migration) 스크립트는 필요 없음.

## 4. 호환성

| 조합 | 결과 |
| --- | --- |
| 새 앱 + **옛** 함수(지금 라이브) | 옛 `validateRound` 는 모르는 필드를 무시. XP·순위는 지금처럼 쌓이고, 단계·손가락 필드는 저장되지 않음(대시보드에 "–"). `lessonId` 형식(`drill/h1`, `words/w1`)은 옛 정규식 `^[A-Za-z0-9/_-]{1,40}$` 을 통과 |
| 옛 앱 + **새** 함수 | 새 필드가 없으면 기존과 같게 동작(`lastMode ''`). 옛 `lessonId`(`u01/syl`)도 통과 |

## 5. 적용 순서 (대표님 승인 후)

1. **functions 먼저**: `npx firebase deploy --project starroad-hangul-school --only functions --non-interactive --force` (또는 deploy 워크플로의 functions 대상). 옛 앱과 호환되므로 먼저 올려도 라이브가 깨지지 않음.
2. 그다음 **hosting**(새 앱): deploy 워크플로로 main 을 배포.
3. firestore rules·indexes 는 바뀐 게 없으므로 배포 불필요.

## 6. 확인한 것 (이 세션, 에뮬레이터)

- `npm run test:rules` (Firestore 에뮬레이터, 프로젝트 demo-hangul-school): 8개 통과.
- `npm run test:e2e` (Auth·Functions·Firestore 에뮬레이터): 1개 통과. 강사 반 만들기 → 학생 둘 코드 가입 → 옛 형식 판 제출(새 필드 없이) → 잘못된 `stageId` 거부 → 드릴 판 제출 시 `cpm 48, stageNo 1, passed true` → 강사가 읽은 member 문서에 새 필드 확인, 옛 형식 학생은 `stageNo 0, lastMode ''` → 숨김·가입 실패 제한·나가기.
- `npm test` 의 `tests/classLogic.test.ts`: 새 필드 검증·통과 판정·옛 문서 처리 4개 포함.
- **미검증**: 실서버(asia-northeast3) 배포 후 동작, 실제 라이브 member 문서에 대한 첫 갱신.

## 7. 되돌리는 법

- functions: 이전 커밋(main 2f51f87)의 `functions/` 로 다시 배포. 새로 생긴 필드는 남아도 옛 함수·옛 앱이 읽지 않으므로 무해. 지우고 싶으면 Admin SDK 로 `FieldValue.delete()` 일괄 처리(필요할 때 따로 스크립트 작성, 이번에는 만들지 않음).
- hosting: Firebase 콘솔 Hosting 의 이전 릴리스로 롤백, 또는 main 2f51f87 을 다시 배포.
