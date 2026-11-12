# 체험 잠금 해제 (REQ-011)

한 일: `?trial=코드` 링크로 모든 유닛·단계·게임 열기. 코드는 `VITE_TRIAL_CODES`에서만 읽음(비면 해제 안 됨). 만료 2026-12-31 23:59 KST, 상단 '체험 모드' 배너와 끄기 버튼, 잘못된 코드·만료 안내. 체험 플래그는 별도 키 `hs.trial.v1`(교사 unlockAll·진도와 독립, ClassPage 무변경).
메일에 넣을 사용법: `https://hangul-school.vercel.app/?trial=<체험코드>` (해시 경로 뒤 `#/course?trial=<체험코드>`도 동작)
PR: https://github.com/alt5713/hangul-school/pull/11 (머지·배포 안 함)
배포 시 필요: Vercel Preview/Production 환경변수 `VITE_TRIAL_CODES`(쉼표 구분) 등록 후 재배포. 비어 있으면 해제 안 됨.
로컬 확인: npm test 101 통과, tsc·build 통과, 헤드리스 Chromium(preview)에서 체험 링크·유지·끄기·잘못된 코드·일반 흐름(유닛 1만 열림) 확인. 라이브·실기기·스크린리더 미검증.
브랜치: feat/trial-unlock-1112 · 기능 커밋 8f1cbe2
남은 일: 소유자 환경변수 등록, PR 검수·머지·배포. CI 결과는 PR에서 확인.
Open questions: 만료는 23:59:59 KST까지 유효로 가정. 이미 열린 브라우저의 체험 플래그는 코드를 환경변수에서 빼도 만료/끄기 전까지 유지됨.
