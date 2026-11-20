import { Component, useEffect, useState, type ReactNode } from 'react';
import { useLang, tr } from '../lib/i18n';
import { storageHasFailed, subscribeHealth } from '../lib/health';

/** Offline + "progress could not be saved" banners. Practice keeps working in both cases. */
export function Notices() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  const [failed, setFailed] = useState(storageHasFailed);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    const unsub = subscribeHealth(() => setFailed(storageHasFailed()));
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      unsub();
    };
  }, []);
  if (online && !failed) return null;
  return (
    <div className="sr-alerts" role="status">
      {!online && (
        <p className="sr-alert">
          {L('You are offline. Typing practice still works; sending results to your class needs a connection.', '오프라인이에요. 타자 연습은 계속 쓸 수 있고, 반에 기록을 보내려면 연결이 필요해요.')}
        </p>
      )}
      {failed && (
        <p className="sr-alert err">
          {L('Progress could not be saved on this device (private mode or full storage). It will be lost when you close the page.', '이 기기에 진도를 저장하지 못했어요(시크릿 모드이거나 저장 공간이 가득 참). 페이지를 닫으면 사라져요.')}
        </p>
      )}
    </div>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="card">
        <h1>Something went wrong / 문제가 생겼어요</h1>
        <p>Your saved progress is safe. / 저장된 진도는 그대로예요.</p>
        <p className="row">
          <a className="btn primary" href="#/" onClick={() => setTimeout(() => window.location.reload(), 0)}>Home / 홈</a>
        </p>
      </section>
    );
  }
}

export function NotFound() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  return (
    <section className="card">
      <h1>{L('Page not found', '페이지를 찾을 수 없어요')}</h1>
      <p className="row">
        <a className="btn primary" href="#/">{L('Home', '홈')}</a>
        <a className="btn ghost" href="#/drill">{L('Key practice', '자리 연습')}</a>
      </p>
    </section>
  );
}

/** Old bookmarks (course, letters, listening, TOPIK, My Text …) land here after the 2026-11 overhaul. */
export function Retired() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  return (
    <section className="card" data-testid="retired">
      <h1>{L('This page has moved on', '정리된 기능이에요')}</h1>
      <p className="muted">{L('Hangul School is now a typing practice tool for language institutes. Letter lessons, the course, listening, translation and TOPIK writing were removed. Your typing records are still saved.', '한글스쿨은 이제 어학당용 타자 연습 도구예요. 글자 배우기, 코스, 듣기, 번역, TOPIK 쓰기는 정리했어요. 타자 기록은 그대로 남아 있어요.')}</p>
      <p className="row">
        <a className="btn primary" href="#/drill">{L('Key practice', '자리 연습')}</a>
        <a className="btn ghost" href="#/">{L('Home', '홈')}</a>
      </p>
    </section>
  );
}
