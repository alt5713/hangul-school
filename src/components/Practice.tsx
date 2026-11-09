import { useEffect, useMemo, useRef, useState } from 'react';
import type { PracticeSet } from '../data/curriculum';
import { decompose, disassemble } from '../lib/jamo';
import { romanize } from '../lib/romanize';
import { accuracy, effectiveInput, isComplete, matchProgress, speed, stars } from '../lib/score';
import { saveResult, type Result } from '../lib/storage';
import { useLang } from '../lib/i18n';
import { Keyboard } from './Keyboard';

interface Props {
  lesson: PracticeSet;
  showRoman: boolean;
  /** Hide the on-screen keyboard (unit tests). */
  showKeyboard?: boolean;
  onDone: (r: Result) => void;
}

export function Practice({ lesson, showRoman, showKeyboard = true, onDone }: Props) {
  const { t, lang } = useLang();
  const [idx, setIdx] = useState(0);
  const [value, setValue] = useState('');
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

  const item = lesson.items[idx];
  const progress = useMemo(() => matchProgress(value, item.text), [value, item.text]);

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

  function handleChange(raw: string) {
    const next = effectiveInput(raw, item.text);
    if (start === null) {
      setStart(Date.now());
      setNow(Date.now());
    }
    const p = matchProgress(next, item.text);
    if (p.isError) combo.current = 0;
    else if (p.matched > lastMatched.current) {
      combo.current += p.matched - lastMatched.current;
      maxCombo.current = Math.max(maxCombo.current, combo.current);
    }
    lastMatched.current = p.isError ? lastMatched.current : p.matched;
    setComboShown(combo.current);
    if (p.isError && !wasError.current) errors.current += 1;
    wasError.current = p.isError;
    setValue(next);

    if (isComplete(next, item.text)) {
      typedJamo.current += disassemble(item.text).length;
      wasError.current = false;
      lastMatched.current = 0;
      inputRef.current?.blur(); // end the IME composition so it cannot leak into the next item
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
        setValue('');
      }
    }
  }

  const liveAcc = accuracy(typedJamo.current, typedJamo.current + errors.current);
  const liveSpeed = elapsed > 0 ? speed(typedJamo.current, Math.max(elapsed, 3000)) : 0;
  const parts = Array.from(item.text).length === 1 ? decompose(item.text) : null;
  const breakdown = parts ? [parts.initial, parts.vowel, parts.final].filter(Boolean).join(' + ') + ` = ${item.text}` : '';
  const chars = Array.from(item.text);
  const typedChars = Array.from(value);

  return (
    <div className="practice">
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
        <div className="p-target" lang="ko">
          {chars.map((c, i) => {
            const typed = typedChars[i];
            const cls = typed === undefined ? '' : typed === c ? 'ok' : i === typedChars.length - 1 ? 'cur' : 'bad';
            return <span key={i} className={`ch ${cls}`}>{c === ' ' ? ' ' : c}</span>;
          })}
        </div>
        {breakdown && <div className="p-break" lang="ko">{breakdown}</div>}
        {showRoman && <div className="p-roman">{item.roman ?? romanize(item.text)}</div>}
        {item.en && <div className="p-en">{item.en}</div>}
      </div>

      <input
        key={idx}
        ref={inputRef}
        className="p-input"
        lang="ko"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={t('typeHere')}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        aria-label={`${lesson.title[lang]} ${idx + 1}: ${item.text}`}
        aria-invalid={progress.isError}
        aria-describedby="ime-tip"
      />
      <p id="ime-tip" className="muted small">{t('imeTip')}</p>
      <p className="sr-only" role="status" lang="ko">{progress.isError ? t('typoHint') : ''}</p>

      {showKeyboard && <Keyboard next={progress.nextJamo} />}
      <span className="sr-only" data-total={totalJamo} />
    </div>
  );
}
