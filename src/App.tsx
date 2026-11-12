import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { CoursePage } from './pages/CoursePage';
import { UnitPage } from './pages/UnitPage';
import { StepPage } from './pages/StepPage';
import { SyllabusPage } from './pages/SyllabusPage';
import type { StepId } from './data/curriculum';
import { KeyboardPage } from './pages/KeyboardPage';
import { ClassPage } from './pages/ClassPage';
import { LettersPage } from './pages/LettersPage';
import { BuildPage } from './pages/BuildPage';
import { ClassroomPage } from './pages/ClassroomPage';
import { MinePage } from './pages/MinePage';
import { ListenPage } from './pages/ListenPage';
import { TopikPage } from './pages/TopikPage';
import { MyTextPage } from './pages/MyTextPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ForClassesPage } from './pages/ForClassesPage';
import { ErrorBoundary, NotFound, Notices } from './components/Notices';
import { GamePlayPage, GamesPage } from './pages/GamesPage';
import { useLang } from './lib/i18n';
import { TRIAL_EVENT } from './lib/trial';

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
  if (section === 'course' || section === 'lessons') page = <CoursePage />;
  else if (section === 'unit' && arg && arg2) page = <StepPage key={route} unitId={arg} step={arg2 as StepId} />;
  else if (section === 'unit' && arg) page = <UnitPage key={arg} id={arg} />;
  else if (section === 'syllabus') page = <SyllabusPage />;
  else if (section === 'keyboard') page = <KeyboardPage />;
  else if (section === 'classroom') page = <ClassroomPage />;
  else if (section === 'class') page = <ClassPage />;
  else if (section === 'letters') page = <LettersPage />;
  else if (section === 'build') page = <BuildPage />;
  else if (section === 'mine') page = <MinePage />;
  else if (section === 'listen') page = <ListenPage />;
  else if (section === 'games' && arg && arg2) page = <GamePlayPage key={route} mode={arg} unitId={arg2} />;
  else if (section === 'games') page = <GamesPage />;
  else if (section === 'topik') page = <TopikPage />;
  else if (section === 'mytext') page = <MyTextPage />;
  else if (section === 'privacy') page = <PrivacyPage />;
  else if (section === 'start') page = <ForClassesPage />;
  else if (!section) page = <Home />;
  else page = <NotFound />;

  return <Layout route={route}>
      <Notices />
      <ErrorBoundary key={`${route}|${trialTick}`}>{page}</ErrorBoundary>
    </Layout>;
}
