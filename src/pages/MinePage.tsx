import { useState } from 'react';
import type { PracticeSet } from '../data/curriculum';
import { Practice } from '../components/Practice';
import { SOURCE_LANGS, TranslateError, translateToKorean } from '../lib/translate';
import { loadRoman, loadSets, saveSets, type Result, type SavedSet } from '../lib/storage';
import { useLang, type Key } from '../lib/i18n';

type Pair = { source: string; ko: string };

function toLesson(pairs: Pair[], title: string): PracticeSet {
  return {
    id: 'custom',
    title: { en: title, ko: title },
    items: pairs.filter((p) => p.ko.trim()).map((p) => ({ text: p.ko.trim().replace(/\s+/g, ' '), en: p.source })),
  };
}

export function MinePage() {
  const { t } = useLang();
  const [from, setFrom] = useState('auto');
  const [text, setText] = useState('');
  const [pairs, setPairs] = useState<Pair[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<Key | null>(null);
  const [typing, setTyping] = useState<Pair[] | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [sets, setSets] = useState<SavedSet[]>(loadSets);

  async function run() {
    setErr(null);
    setBusy(true);
    try {
      setPairs(await translateToKorean(text, from));
    } catch (e) {
      setPairs(null);
      const kind = e instanceof TranslateError ? e.kind : 'network';
      setErr(kind === 'quota' ? 'errQuota' : kind === 'empty' ? 'errEmpty' : 'errNetwork');
    } finally {
      setBusy(false);
    }
  }

  if (typing) {
    const lesson = toLesson(typing, t('customTitle'));
    return (
      <>
        <p className="sr-crumb"><a href="#/mine" onClick={(e) => { e.preventDefault(); setTyping(null); setResult(null); }}>← {t('mineTitle')}</a></p>
        <h1>{t('customTitle')}</h1>
        {result ? (
          <section className="card result" aria-live="polite">
            <h2>{t('done')}</h2>
            <p className="stars">{'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</p>
            <p>{t('speed')}: <b>{result.speed}</b> · {t('accuracy')}: <b>{result.accuracy}%</b> · {t('time')}: <b>{result.seconds}s</b></p>
            <p className="row">
              <button className="btn ghost" onClick={() => setResult(null)}>{t('retry')}</button>
              <button className="btn primary" onClick={() => { setTyping(null); setResult(null); }}>{t('mineTitle')}</button>
            </p>
          </section>
        ) : (
          <Practice lesson={lesson} showRoman={loadRoman()} onDone={setResult} />
        )}
      </>
    );
  }

  return (
    <>
      <p className="kicker">STARROAD · MY SENTENCE</p>
      <h1>{t('mineTitle')}</h1>
      <p className="lead">{t('mineLead')}</p>

      <form className="card form wide" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) void run(); }}>
        <label>
          {t('yourLang')}
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            {SOURCE_LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </label>
        <label>
          {t('yourText')} <span className="muted small">— {t('yourTextHint')}</span>
          <textarea data-typing-sound rows={4} value={text} maxLength={600} onChange={(e) => setText(e.target.value)} />
        </label>
        <button className="btn primary" type="submit" disabled={busy || !text.trim()}>{busy ? t('translating') : t('translate')}</button>
        <p className="muted small">{t('mineNote')}</p>
        {err && <p className="err" role="alert">{t(err)}</p>}
      </form>

      {pairs && (
        <section className="card" aria-labelledby="ko-h">
          <h2 id="ko-h">{t('koResult')}</h2>
          <ul className="pairs">
            {pairs.map((p, i) => (
              <li key={i}>
                <span className="muted small">{p.source}</span>
                <input
                  lang="ko"
                  data-typing-sound
                  value={p.ko}
                  maxLength={120}
                  onChange={(e) => setPairs(pairs.map((q, j) => (j === i ? { ...q, ko: e.target.value } : q)))}
                />
              </li>
            ))}
          </ul>
          <p className="row">
            <button className="btn primary" onClick={() => setTyping(pairs)}>{t('startTyping')}</button>
            <button
              className="btn ghost"
              onClick={() => {
                const next = [...sets, { id: String(Date.now()), date: new Date().toISOString(), items: pairs }];
                saveSets(next);
                setSets(next.slice(-20));
              }}
            >
              {t('saveSet')}
            </button>
          </p>
        </section>
      )}

      {sets.length > 0 && (
        <section>
          <h2>{t('saved2')}</h2>
          <ul className="hub-grid">
            {sets.slice().reverse().map((s) => (
              <li key={s.id}>
                <div className="hub-card">
                  <p lang="ko" style={{ color: 'var(--text)' }}>{s.items[0].ko}{s.items.length > 1 ? ` +${s.items.length - 1}` : ''}</p>
                  <p className="small">{s.items[0].source}</p>
                  <p className="row" style={{ marginTop: 10 }}>
                    <button className="btn ghost sm" onClick={() => setTyping(s.items)}>{t('practiceAgain')}</button>
                    <button className="btn ghost sm" onClick={() => { const n = sets.filter((x) => x.id !== s.id); saveSets(n); setSets(n); }}>{t('remove')}</button>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
