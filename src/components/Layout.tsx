import { useEffect, useState, type ReactNode } from 'react';
import { TRIAL_EVENT, clearTrialNotice, endTrial, getTrialNotice, isTrialActive } from '../lib/trial';
import { LANGS, tr, useLang } from '../lib/i18n';
import { ensureAudio, getSound, playTypingSound, updateSound } from '../lib/sound';

const LINKS = [
  { to: '/', k: 'navHome' },
  { to: '/course', k: 'navCourse' },
  { to: '/games', k: 'navGames' },
  { to: '/letters', k: 'navLetters' },
  { to: '/build', k: 'navBuild' },
  { to: '/keyboard', k: 'navKeyboard' },
  { to: '/topik', k: 'navTopik' },
  { to: '/listen', k: 'navListen' },
  { to: '/mytext', k: 'navMyText' },
  { to: '/mine', k: 'navMine' },
  { to: '/classroom', k: 'navClassroom' },
  { to: '/class', k: 'navClass' },
  { to: '/syllabus', k: 'navSyllabus' },
] as const;

function SoundToggle() {
  const { lang } = useLang();
  const [on, setOn] = useState(() => getSound().on);
  const label = on ? tr(lang, 'Turn typing sound off', '타자 소리 끄기') : tr(lang, 'Turn typing sound on', '타자 소리 켜기');
  return (
    <button type="button" className="sound-toggle" aria-pressed={on} aria-label={label} title={label}
      onClick={() => { const n = !on; updateSound({ on: n }); setOn(n); if (n) { ensureAudio(); playTypingSound('key'); } }}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
        {on ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></> : <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>}
      </svg>
    </button>
  );
}

export function Layout({ route, children }: { route: string; children: ReactNode }) {
  const { t, lang, setLang } = useLang();
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump((n) => n + 1);
    window.addEventListener(TRIAL_EVENT, f);
    return () => window.removeEventListener(TRIAL_EVENT, f);
  }, []);
  const trial = isTrialActive();
  const notice = getTrialNotice();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const section = '/' + (route.split('/')[1] ?? '');
  const current = section === '/unit' ? '/course' : section;
  return (
    <>
      <a className="sr-skip" href="#main">{t('skip')}</a>
      <header className="sr-header">
        <div className="sr-header-row">
          <a className="sr-brand" href="#/">★ {t('brand')} <span className="sr-sub">{t('sub')}</span></a>
          <div className="sr-header-tools">
          <SoundToggle />
          <div className="sr-lang" role="group" aria-label="Language / 언어">
            {LANGS.map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          </div>
        </div>
        {trial && (
          <div className="sr-trial" role="status">
            <span>{L('Trial mode: all units are open', '체험 모드: 모든 유닛이 열려 있어요')}</span>
            <button type="button" onClick={endTrial}>{L('Turn off', '체험 끄기')}</button>
          </div>
        )}
        {!trial && notice && (
          <div className="sr-trial" role="status">
            <span>{notice === 'expired'
              ? L('This trial link has expired.', '이 체험 링크는 기간이 끝났어요.')
              : L('That trial code is not valid.', '체험 코드가 올바르지 않아요.')}</span>
            <button type="button" onClick={clearTrialNotice}>{L('Dismiss', '닫기')}</button>
          </div>
        )}
        <nav className="sr-nav" aria-label="Main">
          <ul>
            {LINKS.map((l) => (
              <li key={l.to}>
                <a href={`#${l.to}`} aria-current={current === l.to ? 'page' : undefined}>{t(l.k)}</a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer className="sr-footer">
        <p className="sr-notice">★ {t('brand')} {t('sub')}</p>
        <p className="sr-copy">{t('footer')} · <a href="#/privacy">{L('Privacy (draft)', '개인정보 안내(초안)')}</a></p>
      </footer>
    </>
  );
}
