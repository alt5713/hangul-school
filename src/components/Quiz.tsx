import { useMemo, useState } from 'react';
import type { Item } from '../data/curriculum';
import { romanize } from '../lib/romanize';
import { speak } from '../lib/speak';
import { useLang } from '../lib/i18n';

type QType = 'read' | 'pick' | 'meaning' | 'listen';
interface Q {
  type: QType;
  prompt: string;
  /** Speak this instead of showing it (listen). */
  audio?: string;
  answer: string;
  options: string[];
}

const roman = (i: Item) => i.roman ?? romanize(i.text);
const shuffle = <T,>(a: T[]) => a.map((v) => [Math.random(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

function build(pool: Item[], level: number, n = 8): Q[] {
  const items = shuffle(pool.filter((i, k) => pool.findIndex((j) => j.text === i.text) === k));
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const types: QType[] = level === 1 ? ['read', 'pick', 'read', 'pick'] : ['meaning', 'meaning', 'pick', 'meaning'];
  if (canSpeak) types.push('listen');
  return items.slice(0, n).map((it, i) => {
    let type = types[i % types.length];
    if (type === 'meaning' && !it.en) type = 'read';
    const field = (x: Item) => (type === 'read' ? roman(x) : type === 'meaning' ? x.en ?? '' : x.text);
    const answer = field(it);
    const distract = shuffle(items.filter((x) => x !== it).map(field).filter((v) => v && v !== answer));
    const options = shuffle([answer, ...Array.from(new Set(distract)).slice(0, 3)]);
    const prompt = type === 'pick' ? (level === 1 ? roman(it) : it.en ?? roman(it)) : it.text;
    return { type, prompt, audio: type === 'listen' ? it.text : undefined, answer, options };
  });
}

export function Quiz({ pool, level, onDone }: { pool: Item[]; level: number; onDone: (pct: number, seconds: number) => void }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  const [round, setRound] = useState(0);
  const qs = useMemo(() => build(pool, level), [pool, level, round]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [start] = useState(Date.now());
  const [finished, setFinished] = useState<number | null>(null);

  if (finished !== null)
    return (
      <section className="card result" aria-live="polite">
        <h2>{L('Quiz finished', '퀴즈 완료')}</h2>
        <p className="stars">{finished}%</p>
        <p className="row">
          <button className="btn ghost" onClick={() => { setRound(round + 1); setI(0); setRight(0); setPicked(null); setFinished(null); }}>
            {L('Try again', '다시 하기')}
          </button>
        </p>
      </section>
    );

  const q = qs[i];
  const ask: Record<QType, string> = {
    read: L('How do you read this?', '어떻게 읽을까요?'),
    pick: L('Which one is it?', '어느 것일까요?'),
    meaning: L('What does it mean?', '무슨 뜻일까요?'),
    listen: L('Listen and choose.', '듣고 고르세요.'),
  };

  function choose(o: string) {
    if (picked) return;
    setPicked(o);
    if (o === q.answer) setRight((r) => r + 1);
  }
  function next() {
    if (i + 1 >= qs.length) {
      const pct = Math.round((right / qs.length) * 100);
      setFinished(pct);
      onDone(pct, Math.round((Date.now() - start) / 1000));
    } else {
      setI(i + 1);
      setPicked(null);
    }
  }

  return (
    <div className="quiz">
      <div className="p-stats"><span>{L('Question', '문제')} <b>{i + 1}</b>/{qs.length}</span><span>{L('Correct', '정답')} <b>{right}</b></span></div>
      <div className="p-bar" aria-hidden="true"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
      <section className="p-card">
        <p className="muted">{ask[q.type]}</p>
        {q.audio ? (
          <button className="btn primary" onClick={() => speak(q.audio!)} autoFocus>🔊 {L('Play', '듣기')}</button>
        ) : (
          <div className={q.type === 'pick' ? 'q-prompt small-prompt' : 'q-prompt'} lang={q.type === 'pick' ? undefined : 'ko'}>{q.prompt}</div>
        )}
      </section>
      <div className="q-opts" role="group">
        {q.options.map((o) => {
          const state = !picked ? '' : o === q.answer ? 'ok' : o === picked ? 'bad' : 'dim';
          return (
            <button key={o} className={`q-opt ${state}`} onClick={() => choose(o)} lang={q.type === 'read' || q.type === 'meaning' ? undefined : 'ko'}>
              {o}
            </button>
          );
        })}
      </div>
      {picked && (
        <p className="row" style={{ justifyContent: 'center' }}>
          <button className="btn primary" onClick={next} autoFocus>{i + 1 >= qs.length ? L('See result', '결과 보기') : L('Next →', '다음 →')}</button>
        </p>
      )}
    </div>
  );
}
