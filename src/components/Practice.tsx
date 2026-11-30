import { useEffect, useMemo, useRef, useState } from 'react';
import type { PracticeSet } from '../data/types';
import { disassemble } from '../lib/jamo';
import { accuracy, cpm, currentJamo, jamoComplete, matchJamo, speed, stars, tailText } from '../lib/score';
import { saveResult, type Mode, type Result } from '../lib/storage';
import type { KeyStats } from '../lib/game';
import { useLang, loc, tr } from '../lib/i18n';
import { Keyboard } from './Keyboard';
import { KeystrokeFX, type KeystrokeFXHandle } from './KeystrokeFX';
import { playTypingSound } from '../lib/sound';
import { guideFor } from '../lib/guide';
import { loadPrefs, savePrefs, useTouchOnly } from '../lib/prefs';
import { NextKey } from './NextKey';

interface Props {
  lesson: PracticeSet;
  mode: Mode;
  /** Hide the on-screen keyboard. */
  showKeyboard?: boolean;
  /** Show which hand and finger presses the next key. */
  guide?: boolean;
  /** How many of the following items to show after the current one. */
  preview?: number;
  onDone: (r: Result, keys: KeyStats) => void;
}

export function Practice({ lesson, mode, showKeyboard = true, guide: showGuide = false, preview = 0, onDone }: Props) {
  const { t, lang } = useLang();
  const [idx, setIdx] = useState(0);
  const [raw, setRaw] = useState('');
  const consumed = useRef(0);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const typedJamo = useRef(0);
  const wrong = useRef(0);
  const lastTotal = useRef(0);
  const wasError = useRef(false);
  const combo = useRef(0);
  const maxCombo = useRef(0);
  const lastMatched = useRef(0);
  const keys = useRef<KeyStats>({});
  const [comboShown, setComboShown] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const fxRef = useRef<KeystrokeFXHandle>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const touch = useTouchOnly();
  const [prefs, setPrefs] = useState(loadPrefs);

  const item = lesson.items[idx];
  const effJamo = useMemo(() => currentJamo(raw, consumed.current, item.text), [raw, item.text, idx]);
  const progress = useMemo(() => matchJamo(effJamo, disassemble(item.text)), [effJamo, item.text]);
  const value = tailText(raw, consumed.current);

  useEffect(() => {
    inputRef.current?.focus();
  }, [idx]);

  useEffect(() => {
    if (start === null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [start]);

  const elapsed = start ? Math.max(0, (now || Date.now()) - start) : 0;
  const bump = (j: string | null, ok: boolean, n = 1) => {
    if (!j) return;
    const k = (keys.current[j] ??= { ok: 0, miss: 0 });
    if (ok) k.ok += n;
    else k.miss += n;
  };

  function handleChange(nextRaw: string) {
    if (start === null) {
      setStart(Date.now());
      setNow(Date.now());
    }
    const total = disassemble(nextRaw).length;
    const added = total - lastTotal.current;
    lastTotal.current = total;
    if (total < consumed.current) consumed.current = total; // backspaced into earlier text
    const eff = currentJamo(nextRaw, consumed.current, item.text);
    const target = disassemble(item.text);
    const p = matchJamo(eff, target);
    if (p.isError && added > 0) {
      wrong.current += added;
      bump(p.nextJamo, false, added);
    }
    if (p.isError) combo.current = 0;
    else if (p.matched > lastMatched.current) {
      combo.current += p.matched - lastMatched.current;
      maxCombo.current = Math.max(maxCombo.current, combo.current);
    }
    if (!p.isError && p.matched > lastMatched.current) {
      const spans = targetRef.current?.querySelectorAll('.ch');
      const n = Math.min(Math.max(Array.from(tailText(nextRaw, consumed.current)).length, 1), spans?.length ?? 1);
      const box = (spans?.[n - 1] ?? targetRef.current)?.getBoundingClientRect();
      if (box) fxRef.current?.burst(box.left + box.width / 2, box.top + box.height / 2, 1 + Math.min(combo.current, 30) / 20);
    }
    lastMatched.current = p.isError ? lastMatched.current : p.matched;
    setComboShown(combo.current);
    if (p.isError && !wasError.current) playTypingSound('error');
    wasError.current = p.isError;
    setRaw(nextRaw);

    if (jamoComplete(eff, item.text)) {
      typedJamo.current += target.length;
      for (const j of target) bump(j, true);
      wasError.current = false;
      lastMatched.current = 0;
      consumed.current = total;
      if (idx + 1 >= lesson.items.length) {
        const ms = Date.now() - (start ?? Date.now());
        const correct = typedJamo.current;
        const acc = accuracy(correct, correct + wrong.current);
        const seconds = Math.round(ms / 1000);
        const r: Result = {
          lessonId: lesson.id,
          date: new Date().toISOString(),
          speed: speed(correct, Math.max(ms, 3000)),
          cpm: cpm(correct, ms / 1000),
          mode,
          accuracy: acc,
          stars: stars(acc),
          seconds,
          jamo: correct,
          maxCombo: maxCombo.current,
        };
        saveResult(r);
        onDone(r, keys.current);
      } else {
        setIdx(idx + 1);
      }
    }
  }

  const liveAcc = accuracy(typedJamo.current, typedJamo.current + wrong.current);
  const liveCpm = elapsed > 0 ? cpm(typedJamo.current, elapsed / 1000) : 0;
  const chars = Array.from(item.text);
  const typedChars = Array.from(value);
  const upcoming = preview > 0 ? lesson.items.slice(idx + 1, idx + 1 + preview) : [];
  const size = chars.length <= 2 ? 'is-key' : chars.length <= 8 ? '' : 'is-long';
  const guide = guideFor(item.text, value, progress.matched, progress.isError);
  const hasMeaning = lesson.items.some((i) => i.en);
  // Phones: the device keyboard is already on screen, so the picture keyboard is off unless the learner turns it on.
  const kbVisible = showKeyboard && (!touch || prefs.kbTouch);
  /** Toggle without taking focus from the typing box (that would close the phone keyboard). */
  const toggle = (key: 'meaning' | 'kbTouch') => ({
    onPointerDown: (e: { preventDefault: () => void }) => e.preventDefault(),
    onClick: () => {
      setPrefs(savePrefs({ [key]: !prefs[key] }));
      inputRef.current?.focus();
    },
  });

  return (
    <div className="practice">
      <KeystrokeFX ref={fxRef} />
      <div className="p-stats" aria-live="off">
        <span>{t('itemOf')} <b>{idx + 1}</b>/{lesson.items.length}</span>
        <span>{tr(lang, 'Speed', '타수')} <b data-testid="live-cpm">{liveCpm}</b> {tr(lang, 'keys/min', '타/분')}</span>
        <span>{t('accuracy')} <b data-testid="live-acc">{liveAcc}%</b></span>
        <span>{t('time')} <b>{Math.floor(elapsed / 1000)}s</b></span>
        <span className={comboShown >= 10 ? 'combo hot' : 'combo'}>{t('combo')} <b>{comboShown}</b></span>
      </div>
      <div className="p-bar" aria-hidden="true">
        <div style={{ width: `${(idx / lesson.items.length) * 100}%` }} />
      </div>

      {(hasMeaning || (showKeyboard && touch)) && (
        <div className="chips p-opts">
          {hasMeaning && (
            <button type="button" className="chip" aria-pressed={prefs.meaning} data-testid="toggle-meaning" {...toggle('meaning')}>
              {tr(lang, 'Meaning', '뜻 보기')}
            </button>
          )}
          {showKeyboard && touch && (
            <button type="button" className="chip" aria-pressed={prefs.kbTouch} data-testid="toggle-kb" {...toggle('kbTouch')}>
              {tr(lang, 'Keyboard picture', '자판 그림')}
            </button>
          )}
        </div>
      )}
      <div className={`p-card ${progress.isError ? 'is-error' : ''}`}>
        <div className={`p-target ${size}`} lang="ko" ref={targetRef} data-testid="p-target">
          {chars.map((c, i) => {
            const typed = typedChars[i];
            const cls = typed === undefined ? '' : typed === c ? 'ok' : i === typedChars.length - 1 ? 'cur' : 'bad';
            const back = guide.kind === 'fix' && guide.backTo === i ? 'back' : '';
            const next = guide.kind === 'space' && guide.slot.charIndex === i ? 'is-next' : '';
            return <span key={i} className={`ch ${cls} ${c === ' ' ? 'sp' : ''} ${back} ${next}`}>{c}</span>;
          })}
        </div>
        {item.note && prefs.meaning && <div className="p-note" lang="ko" data-testid="p-note">{item.note}</div>}
        {item.en && prefs.meaning && <div className="p-en" data-testid="p-meaning">{item.en}</div>}
        {upcoming.length > 0 && (
          <div className="p-next" lang="ko" aria-hidden="true">
            {upcoming.map((u, i) => <span key={i}>{u.text}</span>)}
          </div>
        )}
      </div>

      <div className="p-field">
        <div className="p-echo" aria-hidden="true" lang="ko">{value || <span className="p-ph">{t('typeHere')}</span>}<span className="p-caret" /></div>
        <input
          ref={inputRef}
          className="p-input"
          lang="ko"
          value={raw}
          onChange={(e) => handleChange(e.target.value)}
          placeholder=""
          data-typing-sound
          data-testid="p-input"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label={`${loc(lesson.title, lang)} ${idx + 1}: ${item.text}`}
          aria-invalid={progress.isError}
          aria-describedby="ime-tip"
        />
      </div>
      <NextKey guide={guide} />
      <p id="ime-tip" className="muted small">{t('imeTip')}</p>
      <p className="sr-only" role="status" lang="ko">{progress.isError ? t('typoHint') : ''}</p>

      {kbVisible && <Keyboard next={guide.kind === 'fix' ? null : progress.nextJamo} backspace={guide.kind === 'fix'} guide={showGuide} />}
    </div>
  );
}
