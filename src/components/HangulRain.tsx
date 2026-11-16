import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Unit } from '../data/curriculum';
import { rainPool } from '../data/gamePools';
import { award, rainXp, type AwardResult, type Mastery } from '../lib/game';
import { disassemble } from '../lib/jamo';
import { useLang } from '../lib/i18n';
import { FIELD_H, GAUGE, LANES, ROUND_WORDS, intervalFor, pickLane, pickWord, speedFor, stepDrops, type Drop } from '../lib/rain';
import { romanize } from '../lib/romanize';
import { accuracy, jamoComplete, matchJamo, tailText } from '../lib/score';
import { GameResult } from './GameResult';

/**
 * Hangul Rain: words fall, type them to catch them. Words come only from the units learned so far.
 * Typos never cost anything - only a word that reaches the ground drains the water gauge.
 */
export function HangulRain({ unit }: { unit: Unit }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  const pool = useMemo(() => rainPool(unit), [unit]);

  const [phase, setPhase] = useState<'ready' | 'play' | 'done'>('ready');
  const [drops, setDrops] = useState<Drop[]>([]);
  const [gauge, setGauge] = useState(GAUGE);
  const [cleared, setCleared] = useState(0);
  /** Full IME log. The field is never cleared (see score.ts currentJamo); `consumed` jamo are already used up. */
  const [raw, setRaw] = useState('');
  const consumed = useRef(0);
  const [, setTick] = useState(0);
  const [hints, setHints] = useState(unit.level === 1);
  const [out, setOut] = useState<{ res: AwardResult; cleared: number; fallen: number; typos: number; missed: string[]; flawless: boolean } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const st = useRef({
    drops: [] as Drop[], gauge: GAUGE, cleared: 0, fallen: 0, spawned: 0, typos: 0, nextId: 1, wasError: false,
    finished: false, missed: [] as string[], mastery: {} as Record<string, Mastery>,
  });

  const bump = (j: string, ok: boolean) => {
    const m = (st.current.mastery[j] ??= { ok: 0, miss: 0, ms: 0 });
    if (ok) m.ok++;
    else m.miss++;
  };

  const finish = useCallback(() => {
    const s = st.current;
    if (s.finished) return;
    s.finished = true;
    const acc = s.cleared + s.fallen ? accuracy(s.cleared, s.cleared + s.fallen) : 0;
    const flawless = s.fallen === 0 && s.cleared >= ROUND_WORDS;
    const res = award({
      xp: rainXp(s.cleared, acc),
      mastery: s.mastery,
      best: { key: `rain:${unit.id}`, score: s.cleared, acc },
      run: { perfect: flawless && s.typos === 0, flawless },
    });
    setOut({ res, cleared: s.cleared, fallen: s.fallen, typos: s.typos, missed: s.missed, flawless });
    setPhase('done');
  }, [unit.id]);

  function start() {
    st.current = {
      drops: [], gauge: GAUGE, cleared: 0, fallen: 0, spawned: 0, typos: 0, nextId: 1, wasError: false,
      finished: false, missed: [], mastery: {},
    };
    setDrops([]); setGauge(GAUGE); setCleared(0); setRaw(''); consumed.current = 0; setOut(null);
    setPhase('play');
  }

  useEffect(() => {
    if (phase === 'play') inputRef.current?.focus();
  }, [phase]);

  useEffect(() => {
    if (phase !== 'play') return;
    let raf = 0;
    let last = performance.now();
    let since = intervalFor(0) - 700; // first word arrives quickly
    const frame = (now: number) => {
      const s = st.current;
      if (s.finished) return;
      const dt = Math.min(now - last, 100);
      last = now;
      since += dt;
      let ds = s.drops;
      if (s.spawned < ROUND_WORDS && since >= intervalFor(s.spawned)) {
        const word = pickWord(pool, ds.map((d) => d.text));
        const lane = pickLane(ds);
        if (word && lane !== null) {
          ds = [...ds, { id: s.nextId++, text: word.text, en: word.en, roman: word.roman ?? romanize(word.text), lane, y: -28 }];
          s.spawned++;
          since = 0;
        }
      }
      const step = stepDrops(ds, dt, speedFor(s.cleared));
      if (step.fallen.length) {
        s.gauge -= step.fallen.length;
        s.fallen += step.fallen.length;
        for (const f of step.fallen) {
          s.missed.push(f.text);
          for (const j of disassemble(f.text)) bump(j, false);
        }
        setGauge(Math.max(0, s.gauge));
      }
      s.drops = step.drops;
      setDrops(step.drops);
      if (s.gauge <= 0 || (s.spawned >= ROUND_WORDS && step.drops.length === 0)) {
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [phase, pool, finish]);

  /** Drop what was typed so far (Enter, or after a hit) without touching the field, so the IME is not disturbed. */
  function clearInput(nextRaw = raw) {
    st.current.wasError = false;
    consumed.current = disassemble(nextRaw).length;
  }

  function onChange(nextRaw: string) {
    const s = st.current;
    const all = disassemble(nextRaw);
    if (all.length < consumed.current) consumed.current = all.length; // backspaced into earlier text
    setRaw(nextRaw);
    const eff = all.slice(consumed.current);
    if (!eff.some((j) => j !== ' ')) {
      s.wasError = false;
      return;
    }
    const hit = s.drops.find((d) => jamoComplete(eff, d.text));
    if (hit) {
      s.drops = s.drops.filter((d) => d.id !== hit.id);
      s.cleared++;
      for (const j of disassemble(hit.text)) bump(j, true);
      setDrops(s.drops);
      setCleared(s.cleared);
      clearInput(nextRaw);
      if (s.spawned >= ROUND_WORDS && s.drops.length === 0) finish();
      return;
    }
    const prefixOk = s.drops.some((d) => !matchJamo(eff, disassemble(d.text)).isError);
    if (!prefixOk && !s.wasError) {
      s.typos++;
      s.wasError = true;
      // Blame the next expected letter of the closest word.
      let best: { j: string | null; m: number } = { j: null, m: -1 };
      for (const d of s.drops) {
        const p = matchJamo(eff, disassemble(d.text));
        if (p.matched > best.m) best = { j: p.nextJamo, m: p.matched };
      }
      if (best.j) bump(best.j, false);
    } else if (prefixOk) {
      s.wasError = false;
    }
  }

  const back = '#/games';
  if (phase === 'done' && out)
    return (
      <GameResult
        title={out.flawless ? L('Clear sky!', '맑은 하늘!') : out.cleared >= ROUND_WORDS / 2 ? L('Nice round!', '좋은 판이었어요!') : L('Keep going!', '조금만 더!')}
        stats={[
          [L('Words caught', '잡은 단어'), `${out.cleared}/${ROUND_WORDS}`],
          [L('Missed', '놓친 단어'), out.fallen],
          [L('Typos', '오타'), out.typos],
        ]}
        res={out.res}
        onRetry={start}
        backHref={back}
        extra={
          out.missed.length > 0 && (
            <p className="muted" lang="ko">{L('Review: ', '복습: ')}<b>{[...new Set(out.missed)].join(' · ')}</b></p>
          )
        }
      />
    );

  if (phase === 'ready')
    return (
      <section className="card">
        <p className="lead">
          {L(
            `Words fall from the sky. Type a word to catch it before it hits the ground. ${ROUND_WORDS} words per round. Typos are free; only a missed word costs a drop of water.`,
            `하늘에서 단어가 떨어져요. 땅에 닿기 전에 입력해서 잡으세요. 한 판에 ${ROUND_WORDS}단어. 오타는 괜찮고, 놓친 단어만 물방울이 줄어요.`
          )}
        </p>
        <p className="muted small">
          {L(`Words come only from units 1–${unit.no} (${pool.length} words).`, `유닛 1–${unit.no}에서 배운 단어만 나와요 (${pool.length}단어).`)}{' '}
          {L('Switch your computer to Korean input first. Press Enter to clear the box.', '먼저 컴퓨터 입력을 한국어로 바꿔요. Enter를 누르면 입력창이 지워져요.')}
        </p>
        <label className="check">
          <input type="checkbox" checked={hints} onChange={(e) => setHints(e.target.checked)} />
          {L('Show romanization and meaning', '로마자와 뜻 보기')}
        </label>
        <p><button className="btn primary" onClick={start}>{L('Start', '시작')}</button></p>
      </section>
    );

  const value = tailText(raw, consumed.current);
  const typed = Array.from(value);
  const typedJamo = disassemble(raw).slice(consumed.current);
  return (
    <div className="practice">
      <div className="p-stats" aria-live="off">
        <span>{L('Caught', '잡은 단어')} <b>{cleared}</b>/{ROUND_WORDS}</span>
        <span>{L('Water', '물')} <b className="gauge">{'💧'.repeat(Math.max(0, gauge))}{'·'.repeat(Math.max(0, GAUGE - gauge))}</b></span>
      </div>
      <div className="rain-field" style={{ height: FIELD_H }} aria-hidden="true">
        {drops.map((d) => {
          const match = typedJamo.length > 0 && !matchJamo(typedJamo, disassemble(d.text)).isError;
          return (
            <div key={d.id} className={`drop ${match ? 'is-active' : ''}`} style={{ left: `${LANES[d.lane]}%`, top: d.y }}>
              <span className="drop-w" lang="ko">
                {Array.from(d.text).map((c, i) => {
                  const t = match ? typed[i] : undefined;
                  const cls = t === undefined ? '' : t === c ? 'ok' : i === typed.length - 1 ? 'cur' : 'bad';
                  return <span key={i} className={`ch ${cls}`}>{c}</span>;
                })}
              </span>
              {hints && (
                <span className="drop-h">{d.roman}{d.en ? ` · ${d.en}` : ''}</span>
              )}
            </div>
          );
        })}
        <div className="rain-ground" />
      </div>
      <div className="p-field">
        <div className="p-echo" aria-hidden="true" lang="ko">
          {tailText(raw, consumed.current) || <span className="p-ph">{L('Type the falling word…', '떨어지는 단어를 입력…')}</span>}
          <span className="p-caret" />
        </div>
      <input
        ref={inputRef}
        className="p-input"
        lang="ko"
        value={raw}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            clearInput();
            setTick((t) => t + 1); // re-render so the echo clears
          }
        }}
        placeholder=""
        data-typing-sound
        data-testid="rain-input"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={L('Type the falling word', '떨어지는 단어 입력')}
      />
      </div>
    </div>
  );
}
