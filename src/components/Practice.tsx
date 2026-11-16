import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Item, PracticeSet } from '../data/curriculum';
import { assemblyToShow, disassemble, formatSyllable } from '../lib/jamo';
import { romanize } from '../lib/romanize';
import { accuracy, currentJamo, jamoComplete, matchJamo, speed, stars, tailText } from '../lib/score';
import { loadAssembly, saveResult, type Result } from '../lib/storage';
import { useLang } from '../lib/i18n';
import { Keyboard } from './Keyboard';
import { KeystrokeFX, type KeystrokeFXHandle } from './KeystrokeFX';
import { ensureAudio, getSound, kindForKey, playTypingSound, updateSound } from '../lib/sound';

interface Props {
  lesson: PracticeSet;
  showRoman: boolean;
  /** Jamo assembly under the target. Default: the saved setting. */
  showAssembly?: boolean;
  /** Hide the on-screen keyboard (unit tests). */
  showKeyboard?: boolean;
  onDone: (r: Result) => void;
  /** Dictation: hide the target letters until they are typed correctly. */
  blind?: boolean;
  /** Extra controls under the target card (e.g. play the recorded line). */
  extra?: (item: Item, index: number) => ReactNode;
}

export function Practice({ lesson, showRoman, showAssembly = loadAssembly(), showKeyboard = true, onDone, blind = false, extra }: Props) {
  const { t, lang } = useLang();
  const [idx, setIdx] = useState(0);
  const [raw, setRaw] = useState('');
  const consumed = useRef(0);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const typedJamo = useRef(0);
  const errors = useRef(0);
  const wasError = useRef(false);
  const combo = useRef(0);
  const maxCombo = useRef(0);
  const lastMatched = useRef(0);
  const [comboShown, setComboShown] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const fxRef = useRef<KeystrokeFXHandle>(null);
  const targetRef = useRef<HTMLDivElement>(null);
  const [soundOn, setSoundOn] = useState(() => getSound().on);
  // One sound per physical key: keydown plays it; a change with no preceding keydown (some mobile keyboards) plays it here.
  const keySounded = useRef(false);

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

  const totalJamo = useMemo(
    () => lesson.items.reduce((s, i) => s + disassemble(i.text).length, 0),
    [lesson]
  );

  const elapsed = start ? Math.max(0, (now || Date.now()) - start) : 0;

  function toggleSound() {
    const on = !soundOn;
    updateSound({ on });
    setSoundOn(on);
    if (on) {
      ensureAudio();
      playTypingSound('key');
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    ensureAudio();
    keySounded.current = true; // a keydown always precedes its own input; held-key repeats make input but no sound
    const kind = kindForKey({ key: e.key, repeat: e.repeat, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey });
    if (kind) playTypingSound(kind);
  }

  function handleChange(nextRaw: string) {
    const typedNew = disassemble(nextRaw).length > disassemble(raw).length;
    if (!keySounded.current && typedNew) playTypingSound('key');
    keySounded.current = false;
    if (start === null) {
      setStart(Date.now());
      setNow(Date.now());
    }
    const total = disassemble(nextRaw).length;
    if (total < consumed.current) consumed.current = total; // backspaced into earlier text
    const eff = currentJamo(nextRaw, consumed.current, item.text);
    const target = disassemble(item.text);
    const p = matchJamo(eff, target);
    if (p.isError) combo.current = 0;
    else if (p.matched > lastMatched.current) {
      combo.current += p.matched - lastMatched.current;
      maxCombo.current = Math.max(maxCombo.current, combo.current);
    }
    if (!p.isError && p.matched > lastMatched.current) {
      // pop at the letter that was just typed; bigger as the combo grows
      const spans = targetRef.current?.querySelectorAll('.ch');
      const n = Math.min(Math.max(Array.from(tailText(nextRaw, consumed.current)).length, 1), spans?.length ?? 1);
      const box = (spans?.[n - 1] ?? targetRef.current)?.getBoundingClientRect();
      if (box) fxRef.current?.burst(box.left + box.width / 2, box.top + box.height / 2, 1 + Math.min(combo.current, 30) / 20);
    }
    lastMatched.current = p.isError ? lastMatched.current : p.matched;
    setComboShown(combo.current);
    if (p.isError && !wasError.current) {
      errors.current += 1;
      playTypingSound('error');
    }
    wasError.current = p.isError;
    setRaw(nextRaw);

    if (jamoComplete(eff, item.text)) {
      typedJamo.current += target.length;
      wasError.current = false;
      lastMatched.current = 0;
      consumed.current = total; // everything typed so far is credited; the next item starts after it
      if (idx + 1 >= lesson.items.length) {
        const ms = Date.now() - (start ?? Date.now());
        const correct = typedJamo.current;
        const acc = accuracy(correct, correct + errors.current);
        const r: Result = {
          lessonId: lesson.id,
          date: new Date().toISOString(),
          speed: speed(correct, Math.max(ms, 3000)),
          accuracy: acc,
          stars: stars(acc),
          seconds: Math.round(ms / 1000),
          jamo: correct,
          maxCombo: maxCombo.current,
        };
        saveResult(r);
        onDone(r);
      } else {
        setIdx(idx + 1);
      }
    }
  }

  const liveAcc = accuracy(typedJamo.current, typedJamo.current + errors.current);
  const liveSpeed = elapsed > 0 ? speed(typedJamo.current, Math.max(elapsed, 3000)) : 0;
  const chars = Array.from(item.text);
  const typedChars = Array.from(value);
  const assembly = assemblyToShow(item.text, typedChars.length);
  const cur = Math.min(typedChars.length, chars.length - 1);

  return (
    <div className="practice" onPointerDown={() => ensureAudio()}>
      <KeystrokeFX ref={fxRef} />
      <button type="button" className="sound-toggle" aria-pressed={soundOn} onClick={toggleSound}
        aria-label={lang === 'ko' ? '타자 소리' : 'Typing sound'} title={lang === 'ko' ? (soundOn ? '소리 끄기' : '소리 켜기') : (soundOn ? 'Sound off' : 'Sound on')}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          {soundOn ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" /></> : <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>}
        </svg>
      </button>
      <div className="p-stats" aria-live="off">
        <span>{t('itemOf')} <b>{idx + 1}</b>/{lesson.items.length}</span>
        <span>{t('speed')} <b>{liveSpeed}</b></span>
        <span>{t('accuracy')} <b>{liveAcc}%</b></span>
        <span>{t('time')} <b>{Math.floor(elapsed / 1000)}s</b></span>
        <span className={comboShown >= 10 ? 'combo hot' : 'combo'}>{t('combo')} <b>{comboShown}</b></span>
      </div>
      <div className="p-bar" aria-hidden="true">
        <div style={{ width: `${(idx / lesson.items.length) * 100}%` }} />
      </div>

      <div className={`p-card ${progress.isError ? 'is-error' : ''}`}>
        <div className="p-target" lang="ko" ref={targetRef}>
          {chars.map((c, i) => {
            const typed = typedChars[i];
            const cls = typed === undefined ? '' : typed === c ? 'ok' : i === typedChars.length - 1 ? 'cur' : 'bad';
            const shown = blind && cls !== 'ok' && c !== ' ' ? '○' : c;
            return <span key={i} className={`ch ${cls}`}>{shown}</span>;
          })}
        </div>
        {showAssembly && !blind && assembly.length > 0 && (
          <div className="p-break" lang="ko">
            {assembly.map((a, i) => (
              <span key={a.index}>
                {i > 0 && <span className="p-sep"> · </span>}
                <span className={a.index === cur ? 'p-syl now' : 'p-syl'}>{formatSyllable(a)}</span>
              </span>
            ))}
          </div>
        )}
        {showRoman && !blind && <div className="p-roman">{item.roman ?? romanize(item.text)}</div>}
        {item.en && <div className="p-en">{item.en}</div>}
        {extra?.(item, idx)}
      </div>

      <div className="p-field">
        <div className="p-echo" aria-hidden="true" lang="ko">{value || <span className="p-ph">{t('typeHere')}</span>}<span className="p-caret" /></div>
      <input
        ref={inputRef}
        className="p-input"
        lang="ko"
        value={raw}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder=""
        data-testid="p-input"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={`${lesson.title[lang]} ${idx + 1}: ${item.text}`}
        aria-invalid={progress.isError}
        aria-describedby="ime-tip"
      />
      </div>
      <p id="ime-tip" className="muted small">{t('imeTip')}</p>
      <p className="sr-only" role="status" lang="ko">{progress.isError ? t('typoHint') : ''}</p>

      {showKeyboard && <Keyboard next={progress.nextJamo} />}
      <span className="sr-only" data-total={totalJamo} />
    </div>
  );
}
