import type { ReactNode } from 'react';
import { useLang } from '../lib/i18n';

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

export function Layout({ route, children }: { route: string; children: ReactNode }) {
  const { t, lang, setLang } = useLang();
  const section = '/' + (route.split('/')[1] ?? '');
  const current = section === '/unit' ? '/course' : section;
  return (
    <>
      <a className="sr-skip" href="#main">{t('skip')}</a>
      <header className="sr-header">
        <div className="sr-header-row">
          <a className="sr-brand" href="#/">★ {t('brand')} <span className="sr-sub">{t('sub')}</span></a>
          <div className="sr-lang" role="group" aria-label="Language / 언어">
            {(['en', 'ko'] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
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
        <p className="sr-copy">{t('footer')} · <a href="#/privacy">{lang === 'ko' ? '개인정보 안내(초안)' : 'Privacy (draft)'}</a></p>
      </footer>
    </>
  );
}
