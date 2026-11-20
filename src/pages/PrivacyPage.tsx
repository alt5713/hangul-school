import { useLang, tr } from '../lib/i18n';

/** Draft privacy notice. Describes what the current code does; it is not legal advice and has not been reviewed. */
export function PrivacyPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  return (
    <>
      <p className="card err" role="note" style={{ fontWeight: 700 }}>{L('Draft: before legal review. Not final.', '초안: 법무 검토 전이에요. 확정본이 아니에요.')}</p>
      <h1>{L('Privacy (draft)', '개인정보 안내(초안)')}</h1>
      <p className="lead">{L('What this app keeps, where, and what leaves your device. Written from how the code works today.', '이 앱이 무엇을 어디에 보관하고 무엇이 기기 밖으로 나가는지, 지금 코드 기준으로 적었어요.')}</p>

      <section className="card">
        <h2>{L('On your device only', '기기 안에만 있는 것')}</h2>
        <ul>
          <li>{L('Typing records, key-position stage progress, XP, streak, game badges and mistakes per key (browser storage).', '타자 기록, 자리 연습 진도, XP, 연속일, 게임 배지, 키별 오타(브라우저 저장소).')}</li>
          <li>{L('Data saved by earlier versions of this app (course progress and similar) stays in browser storage. It is no longer read; clear this site’s data in your browser to remove it.', '이전 버전이 저장한 데이터(코스 진도 등)는 브라우저 저장소에 남아 있어요. 더 이상 읽지 않으며, 브라우저의 사이트 데이터 삭제로 지울 수 있어요.')}</li>
        </ul>
        <p className="muted small">{L('Delete your records under My records, or clear this site’s data in your browser. Use a nickname, not a full real name.', '내 기록에서 지우거나 브라우저의 사이트 데이터 삭제로 지울 수 있어요. 실명 대신 닉네임을 쓰세요.')}</p>
      </section>

      <section className="card">
        <h2>{L('Can leave your device', '기기 밖으로 나갈 수 있는 것')}</h2>
        <ul>
          <li>{L('Fonts are downloaded from public CDNs (your IP address is visible to them).', '글꼴은 공개 CDN에서 내려받아요(그쪽에서 접속 IP가 보여요).')}</li>
          <li>{L('Class (only if the site owner has set up the class server): email for teachers or optional student sign-in, nickname and typing statistics (speed, accuracy, key-position stage, mistakes per finger), stored in Firebase in Seoul. Other students never see emails.', '반(사이트 운영자가 반 서버를 연결한 경우에만): 교사 또는 선택 가입 학생의 이메일, 닉네임, 타자 기록(타수, 정확도, 자리 연습 단계, 손가락별 오타)이 서울 리전 Firebase에 저장돼요. 다른 학생에게 이메일은 보이지 않아요.')}</li>
        </ul>
      </section>

      <section className="card">
        <h2>{L('Not done yet', '아직 없는 것')}</h2>
        <ul>
          <li>{L('Account deletion button, retention period, parental consent for under-14s, and the server region decision are not settled.', '계정 삭제 버튼, 보관 기간, 만 14세 미만 보호자 동의, 서버 지역 결정은 아직 정해지지 않았어요.')}</li>
          <li>{L('Contact: [to be filled by the site owner]', '문의처: [사이트 운영자가 입력]')}</li>
        </ul>
      </section>
    </>
  );
}
