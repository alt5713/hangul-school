# rules 4절 변경 제안 (배포 권한)

소유자가 2026-11-11 대화에서 "니가 배포해도 됨. 내가 허락할께"라고 말함. rules/는 사람의 영역이라 AI가 직접 고치지 않고 제안으로 남긴다.

## 현재 (rules/한글스쿨_원칙.md 4절)
- AI가 하지 않는 일: main 직접 푸시, `firebase deploy`, DNS, Firestore·보안 규칙 적용, 비밀값 변경, 결제, force-push.

## 제안
- `firebase deploy`와 Firestore·보안 규칙 적용을 "AI가 하는 일"로 옮긴다. 방법은 GitHub Actions의 수동 실행(`.github/workflows/deploy.yml`)이며, 서비스 계정 키와 설정값은 소유자가 GitHub Secrets/Variables에 직접 넣는다.
- 그대로 AI가 하지 않는 일: DNS, 비밀값 변경(키 생성·교체), 결제, force-push.
- 배포 뒤에는 무엇을 배포했는지(대상, 커밋)를 소유자에게 알린다.

## 이유
소유자가 직접 배포하면 매번 소유자의 시간이 든다. 키를 AI가 보지 않는 Actions 방식이면 비밀값 원칙(3절)을 지키면서 위임할 수 있다.
