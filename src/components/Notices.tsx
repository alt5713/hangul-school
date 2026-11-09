import { Component, useEffect, useState, type ReactNode } from 'react';
import { useLang } from '../lib/i18n';
import { storageHasFailed, subscribeHealth } from '../lib/health';
import { hasKoVoice } from '../lib/speak';

/** Offline + "progress could not be saved" banners. The course keeps working in both cases. */
export function Notices() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  const [online, setOnline] = useState(() => navigator.onLine !== false);
  const [failed, setFailed] = useState(storageHasFailed);
  const [noVoice, setNoVoice] = useState(false);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    const checkVoice = () => setNoVoice('speechSynthesis' in window && window.speechSynthesis.getVoices().length > 0 && !hasKoVoice());
    checkVoice();
    if ('speechSynthesis' in window) window.speechSynthesis.addEventListener?.('voiceschanged', checkVoice);
    const unsub = subscribeHealth(() => setFailed(storageHasFailed()));
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      if ('speechSynthesis' in window) window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoice);
      unsub();
    };
  }, []);
  if (online && !failed && !noVoice) return null;
  return (
    <div className="sr-alerts" role="status">
      {!online && (
        <p className="sr-alert">
          {L('You are offline. Lessons and typing still work; class sending and translation need a connection.', '오프라인이에요. 수업과 타자 연습은 계속 쓸 수 있고, 반 전송과 번역만 연결이 필요해요.')}
        </p>
      )}
      {noVoice && (
        <p className="sr-alert">
          {L('No Korean voice is installed on this device, so audio may sound wrong. Install a Korean voice in your system language settings (or use Chrome/Edge).', '이 기기에 한국어 음성이 없어서 발음이 어색할 수 있어요. 시스템 언어 설정에서 한국어 음성을 설치하거나 Chrome/Edge를 써 보세요.')}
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
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  return (
    <section className="card">
      <h1>{L('Page not found', '페이지를 찾을 수 없어요')}</h1>
      <p className="row">
        <a className="btn primary" href="#/">{L('Home', '홈')}</a>
        <a className="btn ghost" href="#/course">{L('Course', '코스')}</a>
      </p>
    </section>
  );
}
