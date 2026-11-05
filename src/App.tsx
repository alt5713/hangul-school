import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Lessons } from './pages/Lessons';
import { LessonPage } from './pages/LessonPage';
import { KeyboardPage } from './pages/KeyboardPage';
import { ClassPage } from './pages/ClassPage';
import { LettersPage } from './pages/LettersPage';
import { BuildPage } from './pages/BuildPage';
import { MinePage } from './pages/MinePage';
import { useLang } from './lib/i18n';

function currentRoute() {
  const h = window.location.hash.replace(/^#/, '') || '/';
  return h.split('#')[0] || '/';
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const { lang } = useLang();

  useEffect(() => {
    const onHash = () => {
      setRoute(currentRoute());
      const anchor = window.location.hash.split('#')[2];
      if (anchor) requestAnimationFrame(() => document.getElementById(anchor)?.scrollIntoView());
      else window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const [, section, arg] = route.split('/');
  let page;
  if (section === 'lessons') page = <Lessons />;
  else if (section === 'lesson' && arg) page = <LessonPage key={arg} id={arg} />;
  else if (section === 'keyboard') page = <KeyboardPage />;
  else if (section === 'class') page = <ClassPage />;
  else if (section === 'letters') page = <LettersPage />;
  else if (section === 'build') page = <BuildPage />;
  else if (section === 'mine') page = <MinePage />;
  else page = <Home />;

  return <Layout route={route}>{page}</Layout>;
}
