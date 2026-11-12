# 체험 잠금 해제 (REQ-011, v2 Firebase Hosting)

한 일: `?trial=코드` 링크로 모든 유닛·단계·게임 열기(PR #11 기존 구현 유지). 이번 수정: `deploy.yml` Build env에 `VITE_TRIAL_CODES: ${{ vars.VITE_TRIAL_CODES }}` 주입(필수 검사에는 넣지 않음, 비면 해제 안 됨)과 안내 URL·README·RES·status의 Vercel → Firebase 정정. 운영 코드 값은 어디에도 적지 않음.
메일에 넣을 사용법: `https://starroad-hangul-school.web.app/?trial=<체험코드>` (또는 `#/course?trial=<체험코드>`)
PR: https://github.com/alt5713/hangul-school/pull/11 (머지·배포 안 함, Deploy to Firebase 실행 안 함)
배포 시 필요: GitHub Settings → Actions → Variables에 `VITE_TRIAL_CODES` 등록 + 이번 커밋의 deploy.yml 주입 + 승인 후 Actions `Deploy to Firebase` 수동 실행(hosting 포함). 값은 빌드 시점에 들어가므로 등록만으로는 부족하고 재배포가 필요.
로컬 확인: npm test 101 통과, tsc·build 통과(이번 수정 후 재실행). deploy.yml 변경은 실제 Actions 실행으로 확인하지 않음(미검증). 라이브·실기기·스크린리더 미검증.
브랜치: feat/trial-unlock-1112
남은 일: 승인, 변수 등록, 수동 배포.
Open questions: 만료는 23:59:59 KST까지로 가정. 열린 브라우저의 체험 플래그는 만료/끄기까지 유지. GA4(한글스쿨 전용 새 측정 ID 필요)와 Firebase Storage는 후속 제안, 이번 범위 아님.
