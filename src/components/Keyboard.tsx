import type { CSSProperties } from 'react';
import { KEY_LAYOUT, KEY_JAMO } from '../lib/jamo';
import { FINGERS, HOME_KEYS, KEY_FINGER, hintFor, type FingerId } from '../lib/fingers';
import { useLang, loc, tr } from '../lib/i18n';

interface Props {
  /** Next jamo (or ' ') the learner should type. */
  next?: string | null;
  /** Show the Latin letter on each key. */
  showLatin?: boolean;
  /** jamo -> 0..1 weakness; keys glow red (weak-letter map). */
  heat?: Record<string, number>;
  /** Tint each key with the colour of the finger that presses it. */
  fingerColors?: boolean;
  /** Under the keyboard: which hand and finger presses the next key, and a small hand diagram. */
  guide?: boolean;
  /** After a typo: light Backspace instead of a letter key (the letter cannot be typed until the typo is gone). */
  backspace?: boolean;
}

const LEFT_HAND: FingerId[] = ['L5', 'L4', 'L3', 'L2', 'TH'];
const RIGHT_HAND: FingerId[] = ['TH', 'R2', 'R3', 'R4', 'R5'];

export function Keyboard({ next, showLatin = true, heat, fingerColors = true, guide = false, backspace = false }: Props) {
  const { lang } = useLang();
  const hint = backspace ? null : hintFor(next);
  const target = hint && hint.key !== ' ' ? hint : null;
  const spaceNext = hint?.key === ' ';
  const shiftKey = (side: 'left' | 'right') => (
    <div className={`kb-key kb-wide ${fingerColors ? `f-${side === 'left' ? 'L5' : 'R5'}` : ''} ${target?.shift === side ? 'is-next' : ''}`} data-key={`shift-${side}`}>Shift</div>
  );
  return (
    <div className="kb-wrap">
      <div className="kb" role="img" aria-label={tr(lang, 'Korean 2-set keyboard, coloured by finger', '두벌식 한글 자판, 손가락별 색')}>
        {KEY_LAYOUT.map((row, ri) => (
          <div className="kb-row" key={ri} style={{ marginLeft: ri === 1 ? '12px' : undefined }}>
            {ri === 2 && shiftKey('left')}
            {row.map((k) => {
              const jm = KEY_JAMO[k];
              const hit = target?.key === k;
              const h = Math.max(heat?.[jm.base] ?? 0, jm.shift ? heat?.[jm.shift] ?? 0 : 0);
              return (
                <div
                  key={k}
                  data-key={k}
                  style={h > 0 ? ({ '--heat': h } as CSSProperties) : undefined}
                  className={`kb-key ${fingerColors ? `f-${KEY_FINGER[k]}` : ''} ${hit ? 'is-next' : ''} ${h > 0 ? 'has-heat' : ''} ${HOME_KEYS.includes(k) ? 'is-home' : ''} ${'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅛㅜㅠㅡㅣ'.includes(jm.base) ? 'is-vowel' : 'is-cons'}`}>
                  <span className="kb-jamo">{hit && target?.shift && jm.shift ? jm.shift : jm.base}</span>
                  {jm.shift && <span className="kb-shift">{jm.shift}</span>}
                  {showLatin && <span className="kb-latin">{k.toUpperCase()}</span>}
                </div>
              );
            })}
            {ri === 2 && shiftKey('right')}
          </div>
        ))}
        <div className="kb-row">
          <div className={`kb-key kb-space ${fingerColors ? 'f-TH' : ''} ${spaceNext ? 'is-next' : ''}`} data-key="space">Space</div>
          <div className={`kb-key kb-wide ${fingerColors ? 'f-R5' : ''} ${backspace ? 'is-next' : ''}`} data-key="backspace" aria-label="Backspace">⌫</div>
        </div>
      </div>
      {guide && (
        <div className="kb-guide">
          <p className="kb-hint" aria-live="polite" data-testid="finger-hint">
            {backspace ? (
              <>
                <b>⌫ Backspace</b>
                <span> · {loc(FINGERS.R5.name, lang)}</span>
              </>
            ) : hint ? (
              <>
                <b>{loc(FINGERS[hint.finger].name, lang)}</b>
                {hint.key !== ' ' && <span className="kb-hint-key"> · {hint.key.toUpperCase()}</span>}
                {hint.shift && <span> + {hint.shift === 'right' ? tr(lang, 'right Shift (right pinky)', '오른쪽 Shift (오른손 새끼)') : tr(lang, 'left Shift (left pinky)', '왼쪽 Shift (왼손 새끼)')}</span>}
              </>
            ) : (
              <span className="muted">{tr(lang, 'Rest your fingers on the home row: A S D F · J K L', '기본자리에 손가락을 올려요: A S D F · J K L')}</span>
            )}
          </p>
          <div className="hands" aria-hidden="true">
            {[LEFT_HAND, RIGHT_HAND].map((hand, hi) => (
              <div key={hi} className={`hand ${hi === 0 ? 'left' : 'right'}`}>
                {hand.map((f) => {
                  const on = (backspace && f === 'R5') || hint?.finger === f || (hint?.shift && f === (hint.shift === 'left' ? 'L5' : 'R5'));
                  return <span key={f} className={`finger fg-${f} f-${f} ${on ? 'is-on' : ''}`} title={loc(FINGERS[f].name, lang)} />;
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
