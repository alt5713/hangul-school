import { Keyboard } from '../components/Keyboard';
import { useLang } from '../lib/i18n';

export function KeyboardPage() {
  const { t } = useLang();
  return (
    <>
      <h1>{t('keyboardTitle')}</h1>
      <p className="lead">{t('keyboardLead')}</p>
      <div className="card"><Keyboard /></div>
    </>
  );
}
