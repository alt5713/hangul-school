import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { KeyboardPage } from './pages/KeyboardPage';
import { ClassPage } from './pages/ClassPage';
import { DrillListPage, DrillPage } from './pages/DrillPage';
import { PracticeListPage, TextPracticePage } from './pages/TextPracticePage';
import { BeautifulListPage, BeautifulPracticePage } from './pages/BeautifulPage';
import { RecordsPage } from './pages/RecordsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { StartPage } from './pages/StartPage';
import { ErrorBoundary, NotFound, Notices, Retired } from './components/Notices';
import { GamePlayPage, GamesPage } from './pages/GamesPage';
import { useLang } from './lib/i18n';
import { TRIAL_EVENT } from './lib/trial';

const RETIRED = new Set(['course', 'lessons', 'unit', 'syllabus', 'letters', 'build', 'listen', 'topik', 'mytext', 'mine']);

function currentRoute() {
  const h = window.location.hash.replace(/^#/, '') || '/';
  return h.split('#')[0] || '/';
}

export default function App() {
  const [route, setRoute] = useState(currentRoute);
  const { lang } = useLang();
  const [trialTick, setTrialTick] = useState(0);
  useEffect(() => {
    const f = () => setTrialTick((n) => n + 1);
    window.addEventListener(TRIAL_EVENT, f);
    return () => window.removeEventListener(TRIAL_EVENT, f);
  }, []);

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

  const [, section, arg, arg2] = route.split('/');
  let page;
  if (section === 'drill' && arg) page = <DrillPage key={arg} id={arg} />;
  else if (section === 'drill') page = <DrillListPage />;
  else if (section === 'practice') page = <PracticeListPage />;
  else if (section === 'beautiful' && arg) page = <BeautifulPracticePage key={arg} id={arg} />;
  else if (section === 'beautiful') page = <BeautifulListPage />;
  else if ((section === 'words' || section === 'short' || section === 'long') && arg) page = <TextPracticePage key={route} kind={section} id={arg} />;
  else if (section === 'games' && arg) page = <GamePlayPage key={route} mode={arg} arg={arg2} />;
  else if (section === 'games') page = <GamesPage />;
  else if (section === 'records') page = <RecordsPage />;
  else if (section === 'class' || section === 'classroom') page = <ClassPage />;
  else if (section === 'keyboard') page = <KeyboardPage />;
  else if (section === 'start') page = <StartPage />;
  else if (section === 'privacy') page = <PrivacyPage />;
  else if (RETIRED.has(section)) page = <Retired />;
  else if (!section) page = <Home />;
  else page = <NotFound />;

  return <Layout route={route}>
      <Notices />
      <ErrorBoundary key={`${route}|${trialTick}`}>{page}</ErrorBoundary>
    </Layout>;
}
