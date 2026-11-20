import { useLang, tr } from '../lib/i18n';

/** Marks a planned paid feature. Display only: there is no plan check, lock or price behind it. */
export function ProBadge({ note }: { note?: boolean }) {
  const { lang } = useLang();
  const label = tr(lang, 'Pro (coming soon)', 'Pro (준비 중)');
  return (
    <>
      <span className="pro-badge" data-testid="pro-badge">{label}</span>
      {note && <span className="muted small"> {tr(lang, 'May become part of a paid plan for institutes. Free during the preview.', '기관용 유료 플랜에 들어갈 수 있어요. 미리보기 동안은 무료예요.')}</span>}
    </>
  );
}
