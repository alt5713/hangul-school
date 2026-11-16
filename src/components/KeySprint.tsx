import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playTypingSound } from '../lib/sound';
import { vowelSound, type Unit } from '../data/curriculum';
import { newJamo, sprintJamo } from '../data/gamePools';
import { award, loadGame, sprintXp, weakness, type AwardResult, type Mastery } from '../lib/game';
import { JAMO_NAMES, keyForJamo } from '../lib/jamo';
import { useLang } from '../lib/i18n';
import { pickWeighted } from '../lib/rain';
import { accuracy } from '../lib/score';
import { GameResult } from './GameResult';
import { Keyboard } from './Keyboard';

const DURATION = 60;

/**
 * Key Sprint: a jamo appears, press its key. Uses the physical key (event.code), so no Korean input
 * language is needed. Letters you miss come back more often; the unit's new letters come up more often too.
 */
export function KeySprint({ unit }: { unit: Unit }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  const pool = useMemo(() => sprintJamo(unit), [unit]);
  const fresh = useMemo(() => newJamo(unit), [unit]);

  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready');
  const [target, setTarget] = useState('');
  const [hits, setHits] = useState(0);
  const [miss, setMiss] = useState(0);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState(DURATION);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [help, setHelp] = useState(true);
  const [missOnTarget, setMissOnTarget] = useState(0);
  const [out, setOut] = useState<{ res: AwardResult; hits: number; acc: number; avgMs: number; bestCombo: number } | null>(null);

  const r = useRef({
    hits: 0, miss: 0, combo: 0, bestCombo: 0, since: 0, ms: 0, target: '', endAt: 0, finished: false,
    mastery: {} as Record<string, Mastery>,
    weights: {} as Record<string, Mastery>,
  });

  const pickNext = useCallback(
    (prev: string | null) =>
      pickWeighted(
        pool,
        (j) => {
          const m = r.current.weights[j];
          return (1 + 4 * (m ? weakness(m) : 0.3)) * (fresh.has(j) ? 2.5 : 1);
        },
        prev
      ),
    [pool, fresh]
  );

  function start() {
    const s = r.current;
    Object.assign(s, { hits: 0, miss: 0, combo: 0, bestCombo: 0, ms: 0, mastery: {}, finished: false, weights: loadGame().mastery });
    s.target = pickNext(null);
    s.since = performance.now();
    s.endAt = Date.now() + DURATION * 1000;
    setTarget(s.target);
    setHits(0); setMiss(0); setCombo(0); setLeft(DURATION); setMissOnTarget(0); setOut(null);
    setPhase('play');
  }

  const finish = useCallback(() => {
    const s = r.current;
    if (s.finished) return;
    s.finished = true;
    const acc = accuracy(s.hits, s.hits + s.miss);
    const res = award({
      xp: sprintXp(s.hits, acc),
      mastery: s.mastery,
      best: { key: `sprint:${unit.id}`, score: s.hits, acc },
      run: { perfect: s.miss === 0 && s.hits >= 10 },
    });
    setOut({ res, hits: s.hits, acc, avgMs: s.hits ? Math.round(s.ms / s.hits) : 0, bestCombo: s.bestCombo });
    setPhase('done');
  }, [unit.id]);

  useEffect(() => {
    if (phase !== 'play') return;
    const id = setInterval(() => {
      const ms = r.current.endAt - Date.now();
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0) finish();
    }, 100);
    return () => clearInterval(id);
  }, [phase, finish]);

  useEffect(() => {
    if (phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const m = /^Key([A-Z])$/.exec(e.code);
      if (!m) return;
      e.preventDefault();
      const s = r.current;
      const want = keyForJamo(s.target);
      if (!want) return;
      const ok = m[1].toLowerCase() === want.key && e.shiftKey === want.shift;
      const mm = (s.mastery[s.target] ??= { ok: 0, miss: 0, ms: 0 });
      playTypingSound(ok ? 'key' : 'error');
      if (ok) {
        const dt = Math.min(performance.now() - s.since, 5000);
        mm.ok++; mm.ms += dt;
        s.hits++; s.ms += dt; s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
        s.target = pickNext(s.target);
        s.since = performance.now();
        setTarget(s.target); setHits(s.hits); setCombo(s.combo); setMissOnTarget(0); setFlash('ok');
      } else {
        mm.miss++; s.miss++; s.combo = 0;
        setMiss(s.miss); setCombo(0); setMissOnTarget((n) => n + 1); setFlash('bad');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, pickNext]);

  useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 140);
    return () => clearTimeout(id);
  }, [flash, hits, miss]);

  const back = '#/games';
  if (phase === 'done' && out)
    return (
      <GameResult
        title={L('Time is up!', '시간 끝!')}
        stats={[
          [L('Keys', '맞힌 키'), out.hits],
          [L('Accuracy', '정확도'), `${out.acc}%`],
          [L('Avg. per key', '키당 평균'), out.avgMs ? `${(out.avgMs / 1000).toFixed(2)}s` : '-'],
          [L('Best combo', '최고 콤보'), out.bestCombo],
        ]}
        res={out.res}
        onRetry={start}
        backHref={back}
      />
    );

  if (phase === 'ready')
    return (
      <section className="card">
        <p className="lead">
          {L(
            `A letter appears. Press its key as fast as you can for ${DURATION} seconds. A wrong key does not cost you anything, but the letter stays until you find it. Your hardest letters come back more often.`,
            `글자가 나오면 그 글자의 키를 눌러요. ${DURATION}초 동안 최대한 많이! 틀려도 감점은 없지만, 맞힐 때까지 같은 글자가 남아요. 어려운 글자는 더 자주 나와요.`
          )}
        </p>
        <p className="muted small">{L('Needs a physical keyboard. You do not need to switch to Korean input.', '물리 키보드가 필요해요. 한국어 입력으로 바꾸지 않아도 돼요.')}</p>
        <label className="check">
          <input type="checkbox" checked={help} onChange={(e) => setHelp(e.target.checked)} />
          {L('Show the key on the keyboard (turn off for a challenge)', '키보드에 정답 키 표시 (끄면 도전 모드)')}
        </label>
        <p><button className="btn primary" onClick={start}>{L('Start', '시작')}</button></p>
      </section>
    );

  const want = keyForJamo(target);
  const showHint = help || missOnTarget >= 2;
  const name = JAMO_NAMES[target]?.ko;
  const sound = vowelSound(target);
  return (
    <div className="practice">
      <div className="p-stats" aria-live="off">
        <span>{L('Time', '시간')} <b>{left}s</b></span>
        <span>{L('Keys', '맞힌 키')} <b>{hits}</b></span>
        <span>{L('Accuracy', '정확도')} <b>{accuracy(hits, hits + miss)}%</b></span>
        <span>{L('Combo', '콤보')} <b>{combo}</b></span>
      </div>
      <div className="p-bar" aria-hidden="true"><div style={{ width: `${(left / DURATION) * 100}%` }} /></div>
      <div className={`p-card sprint-card ${flash === 'bad' ? 'is-error' : ''} ${flash === 'ok' ? 'is-ok' : ''}`}>
        <div className="p-target" lang="ko">{target}</div>
        <div className="p-en">{name ?? (sound ? `“${sound}”` : '')}{want?.shift ? ` · Shift +` : ''}</div>
      </div>
      <Keyboard next={showHint ? target : null} />
      <span className="sr-only" aria-live="polite">{flash === 'bad' ? L('Wrong key', '틀렸어요') : ''}</span>
    </div>
  );
}
