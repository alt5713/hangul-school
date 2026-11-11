import { useLang } from '../lib/i18n';

/** Draft privacy notice. Describes what the current code does; it is not legal advice and has not been reviewed. */
export function PrivacyPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  return (
    <>
      <p className="card err" role="note" style={{ fontWeight: 700 }}>{L('Draft: before legal review. Not final.', '초안: 법무 검토 전이에요. 확정본이 아니에요.')}</p>
      <h1>{L('Privacy (draft)', '개인정보 안내(초안)')}</h1>
      <p className="lead">{L('What this app keeps, where, and what leaves your device. Written from how the code works today.', '이 앱이 무엇을 어디에 보관하고 무엇이 기기 밖으로 나가는지, 지금 코드 기준으로 적었어요.')}</p>

      <section className="card">
        <h2>{L('On your device only', '기기 안에만 있는 것')}</h2>
        <ul>
          <li>{L('Course progress, typing results, XP, streak, game badges, saved sentences, TOPIK Writing results, name and class code typed in My Class (browser storage).', '코스 진도, 타자 결과, XP, 연속일, 게임 배지, 저장한 문장, TOPIK 쓰기 결과, 내 수업에 입력한 이름·반 코드(브라우저 저장소).')}</li>
          <li>{L('Microphone recordings and speech recognition (Whisper runs in your browser; audio is not uploaded and not stored).', '마이크 녹음과 음성 인식(위스퍼는 브라우저 안에서 돌고, 음성은 업로드·저장하지 않아요).')}</li>
          <li>{L('My Text: your pasted text stays on the device.', '내 글: 붙여넣은 글은 기기 안에만 있어요.')}</li>
        </ul>
        <p className="muted small">{L('Clear it under My Class, or clear this site’s data in your browser. Use a nickname or first name, not a full real name.', '내 수업의 지우기 또는 브라우저의 사이트 데이터 삭제로 지울 수 있어요. 실명 대신 닉네임이나 이름만 쓰세요.')}</p>
      </section>

      <section className="card">
        <h2>{L('Can leave your device', '기기 밖으로 나갈 수 있는 것')}</h2>
        <ul>
          <li>{L('My Sentence and the meaning lines in Listen & Learn send the text to a free translation service (MyMemory, or the endpoint the site owner sets).', '내 문장과 듣고 배우기의 뜻 보기는 글을 무료 번역 서비스(MyMemory 또는 사이트 운영자가 정한 주소)로 보내요.')}</li>
          <li>{L('Some browser voices are online voices: the browser may send the text to its vendor. My Text uses on-device voices unless you allow online voices.', '일부 브라우저 음성은 온라인 음성이라 브라우저 제작사로 글이 갈 수 있어요. 내 글은 허용하지 않는 한 기기 안 음성만 써요.')}</li>
          <li>{L('Fonts and the speech model files are downloaded from public CDNs / model hosts (your IP address is visible to them).', '글꼴과 음성 모델 파일은 공개 CDN·모델 서버에서 내려받아요(그쪽에서 접속 IP가 보여요).')}</li>
          <li>{L('Classroom (only if the site owner has set up the class server): email for teachers or optional student sign-in, nickname and learning statistics, stored in Firebase. Other students never see emails.', '우리 반(사이트 운영자가 반 서버를 연결한 경우에만): 교사 또는 선택 가입 학생의 이메일, 닉네임, 학습 기록이 Firebase에 저장돼요. 다른 학생에게 이메일은 보이지 않아요.')}</li>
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
