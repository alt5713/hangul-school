# Vercel 배포 가이드 (StarRoad 한글 학교)

정적 사이트(Vite, 해시 라우팅)라서 서버 설정이 필요 없습니다. 설정은 `vercel.json`에 있습니다.

## 1. 프로젝트 가져오기
1. Vercel에서 **Add New → Project** → GitHub 저장소 `alt5713/hangul-school` 선택
2. 자동 감지: Framework `Vite`, Build `npm run build`, Output `dist` (`vercel.json`과 동일)
3. 환경변수는 **비워 둔 채** 배포 → 코스·타자·퀴즈는 그대로 동작하고, "우리 반"은 안내문과 예시 데이터만 보임

## 2. 브랜치
- 지금 코드는 PR #1 브랜치(`claude/affectionate-ritchie-9so79p`)에 있음 → 이 브랜치의 **미리보기 배포**로 먼저 확인
- 운영 주소는 PR 머지 후 `main`에서 (머지는 소유자 결정)

## 3. 도메인
Vercel 프로젝트 → Settings → Domains → `hangul.kstarroad.com` 추가
→ 안내되는 DNS 값(보통 `CNAME hangul → cname.vercel-dns.com`)을 kstarroad.com DNS에 등록 → 인증서 자동 발급

## 4. 배포 후 확인 (실서버 첫 확인, 아직 미검증)
- 유닛 1을 처음부터 시험까지 진행, 새로고침 후 진도 유지
- 모바일에서 가로 스크롤 없음
- `#/없는주소` → 404 화면
- 한글 입력기(IME)로 실제 타자 입력 → 사람이 직접 확인

## 5. 나중에 반 기능(Firebase)을 켤 때
1. 새 Firebase 프로젝트 생성(프로젝트 한도 문제는 다른 계정 사용 또는 상향 요청)
2. Auth: 이메일/비밀번호 + 익명 켜기, Firestore 생성
3. `firebase deploy --only functions,firestore` (호스팅은 Vercel이 하므로 제외)
4. Vercel → Settings → Environment Variables에 `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` 입력 후 재배포
5. Firebase Authentication → 승인된 도메인에 `hangul.kstarroad.com` 추가

## 주의
- Vercel 무료(Hobby) 플랜은 비상업용 약관이 있음. 대학·어학원 판매 운영은 약관/플랜을 소유자가 확인
- 키·토큰은 문서·커밋에 쓰지 않음. `VITE_*` 값은 Vercel 환경변수에만 입력
- `npm ci`는 devDependencies의 `firebase-tools` 때문에 오래 걸릴 수 있음
