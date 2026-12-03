import { analyticsId, setConsent, useConsent } from '../lib/analytics';
import { tr, useLang } from '../lib/i18n';

export function ConsentBanner() {
  const { lang } = useLang();
  const consent = useConsent();
  if (!analyticsId || consent) return null;
  const L = (en: string, ko: string) => tr(lang, en, ko);
  return (
    <aside className="consent" aria-label={L('Usage statistics', '이용 통계')}>
      <p>
        {L('May we count visits with Google Analytics? It uses cookies and shows us which countries use this site. What you type is never sent.', 'Google Analytics로 방문 수를 세어도 될까요? 쿠키를 쓰고, 어느 나라에서 쓰는지 볼 수 있어요. 입력한 글은 보내지 않아요.')}{' '}
        <a href="#/privacy">{L('Details', '자세히')}</a>
      </p>
      <div className="row">
        <button type="button" className="btn sm ghost" onClick={() => setConsent('denied')}>{L('No thanks', '괜찮아요')}</button>
        <button type="button" className="btn sm ghost" onClick={() => setConsent('granted')}>{L('Allow', '허용')}</button>
      </div>
    </aside>
  );
}
