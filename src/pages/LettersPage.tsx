import { JAMO_NAMES } from '../lib/jamo';
import { speak } from '../lib/speak';
import { useLang } from '../lib/i18n';

const CONS: [string, string, string][] = [
  ['ㄱ', 'g / k', '가수'], ['ㄴ', 'n', '노래'], ['ㄷ', 'd / t', '댄스'], ['ㄹ', 'r / l', '라면'],
  ['ㅁ', 'm', '무대'], ['ㅂ', 'b / p', '별'], ['ㅅ', 's', '사랑'], ['ㅇ', '– / ng', '아이돌'],
  ['ㅈ', 'j', '지하철'], ['ㅊ', 'ch', '춤'], ['ㅋ', 'k', '카페'], ['ㅌ', 't', '팀'],
  ['ㅍ', 'p', '팬'], ['ㅎ', 'h', '하늘'],
];
const VOW: [string, string, string, string][] = [
  ['ㅏ', 'a', '사랑', '아'], ['ㅑ', 'ya', '야구', '야'], ['ㅓ', 'eo', '서울', '어'], ['ㅕ', 'yeo', '여행', '여'],
  ['ㅗ', 'o', '노래', '오'], ['ㅛ', 'yo', '요리', '요'], ['ㅜ', 'u', '무대', '우'], ['ㅠ', 'yu', '우유', '유'],
  ['ㅡ', 'eu', '마음', '으'], ['ㅣ', 'i', '미소', '이'],
];

export function LettersPage() {
  const { t } = useLang();
  return (
    <>
      <p className="kicker">STEP 1</p>
      <h1>{t('lettersTitle')}</h1>
      <p className="lead">{t('lettersLead')}</p>

      <h2>{t('consonants')}</h2>
      <ul className="hub-grid letter-grid">
        {CONS.map(([c, sound, ex]) => (
          <li key={c}>
            <button className="hub-card letter" onClick={() => speak(JAMO_NAMES[c].ko)} aria-label={`${c} ${JAMO_NAMES[c].ko}`}>
              <span className="big" lang="ko">{c}</span>
              <span className="nm" lang="ko">{JAMO_NAMES[c].ko}</span>
              <span className="rm">{JAMO_NAMES[c].roman} · {sound}</span>
              <span className="ex" lang="ko">{t('example')}: {ex}</span>
            </button>
          </li>
        ))}
      </ul>

      <h2 style={{ marginTop: 24 }}>{t('vowels')}</h2>
      <ul className="hub-grid letter-grid">
        {VOW.map(([v, sound, ex, nm]) => (
          <li key={v}>
            <button className="hub-card letter" onClick={() => speak(nm)} aria-label={`${v} ${nm}`}>
              <span className="big vow" lang="ko">{v}</span>
              <span className="nm" lang="ko">{nm}</span>
              <span className="rm">{sound}</span>
              <span className="ex" lang="ko">{t('example')}: {ex}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="row" style={{ marginTop: 20 }}>
        <a className="btn primary" href="#/build">{t('navBuild')} →</a>
      </p>
    </>
  );
}
