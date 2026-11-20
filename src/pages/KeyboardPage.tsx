import { Keyboard } from '../components/Keyboard';
import { FINGERS, FINGER_IDS, KEY_FINGER } from '../lib/fingers';
import { KEY_JAMO } from '../lib/jamo';
import { useLang, loc, tr } from '../lib/i18n';

export function KeyboardPage() {
  const { t, lang } = useLang();
  return (
    <>
      <h1>{t('keyboardTitle')}</h1>
      <p className="lead">{t('keyboardLead')}</p>
      <div className="card"><Keyboard /></div>
      <h2>{tr(lang, 'Which finger presses which key', '손가락별 키')}</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>{tr(lang, 'Finger', '손가락')}</th><th>{tr(lang, 'Keys', '키')}</th></tr></thead>
          <tbody>
            {FINGER_IDS.map((f) => {
              const keys = Object.keys(KEY_FINGER).filter((k) => KEY_FINGER[k] === f);
              const extra = f === 'L5' ? tr(lang, ' · left Shift', ' · 왼쪽 Shift') : f === 'R5' ? tr(lang, ' · right Shift', ' · 오른쪽 Shift') : f === 'TH' ? 'Space' : '';
              return (
                <tr key={f}>
                  <td><span className={`f-dot f-${f}`} aria-hidden="true" /> {loc(FINGERS[f].name, lang)}</td>
                  <td lang="ko">{keys.map((k) => `${k.toUpperCase()} ${KEY_JAMO[k].base}${KEY_JAMO[k].shift ? `/${KEY_JAMO[k].shift}` : ''}`).join(' · ')}{extra}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">{tr(lang, 'Shift is pressed with the pinky of the other hand: ㅃㅉㄸㄲㅆ with the right Shift, ㅒㅖ with the left Shift.', 'Shift는 반대 손 새끼손가락으로 눌러요. ㅃㅉㄸㄲㅆ는 오른쪽 Shift, ㅒㅖ는 왼쪽 Shift.')}</p>
    </>
  );
}
