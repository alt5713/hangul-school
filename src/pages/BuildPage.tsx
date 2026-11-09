import { Builder } from '../components/Builder';
import { useLang } from '../lib/i18n';

export function BuildPage() {
  const { t } = useLang();
  return (
    <>
      <p className="kicker">TOOL</p>
      <h1>{t('buildTitle')}</h1>
      <p className="lead">{t('buildLead')}</p>
      <Builder />
    </>
  );
}
