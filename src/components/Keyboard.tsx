import type { CSSProperties } from 'react';
import { KEY_LAYOUT, KEY_JAMO, keyForJamo } from '../lib/jamo';

interface Props {
  /** Next jamo (or ' ') the learner should type. */
  next?: string | null;
  /** Show the Latin letter on each key. */
  showLatin?: boolean;
  /** jamo -> 0..1 weakness; keys glow red (weak-letter map). */
  heat?: Record<string, number>;
}

export function Keyboard({ next, showLatin = true, heat }: Props) {
  const target = next && next !== ' ' ? keyForJamo(next) : null;
  const spaceNext = next === ' ';
  return (
    <div className="kb" role="img" aria-label="Korean 2-set keyboard">
      {KEY_LAYOUT.map((row, ri) => (
        <div className="kb-row" key={ri} style={{ marginLeft: `${ri * 8}px` }}>
          {ri === 2 && (
            <div className={`kb-key kb-wide ${target?.shift ? 'is-next' : ''}`}>Shift</div>
          )}
          {row.map((k) => {
            const jm = KEY_JAMO[k];
            const hit = target?.key === k;
            const h = Math.max(heat?.[jm.base] ?? 0, jm.shift ? heat?.[jm.shift] ?? 0 : 0);
            return (
              <div
                key={k}
                style={h > 0 ? ({ '--heat': h } as CSSProperties) : undefined}
                className={`kb-key ${hit ? 'is-next' : ''} ${h > 0 ? 'has-heat' : ''} ${jm.base && 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅛㅜㅠㅡㅣ'.includes(jm.base) ? 'is-vowel' : 'is-cons'}`}>
                <span className="kb-jamo">{hit && target?.shift && jm.shift ? jm.shift : jm.base}</span>
                {jm.shift && <span className="kb-shift">{jm.shift}</span>}
                {showLatin && <span className="kb-latin">{k.toUpperCase()}</span>}
              </div>
            );
          })}
        </div>
      ))}
      <div className="kb-row">
        <div className={`kb-key kb-space ${spaceNext ? 'is-next' : ''}`}>Space</div>
      </div>
    </div>
  );
}
