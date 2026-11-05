import { KEY_LAYOUT, KEY_JAMO, keyForJamo } from '../lib/jamo';

interface Props {
  /** Next jamo (or ' ') the learner should type. */
  next?: string | null;
  /** Show the Latin letter on each key. */
  showLatin?: boolean;
}

export function Keyboard({ next, showLatin = true }: Props) {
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
            return (
              <div key={k} className={`kb-key ${hit ? 'is-next' : ''} ${jm.base && 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅛㅜㅠㅡㅣ'.includes(jm.base) ? 'is-vowel' : 'is-cons'}`}>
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
