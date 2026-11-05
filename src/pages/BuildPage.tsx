import { useState } from 'react';
import { FINALS, INITIALS, JAMO_NAMES, VOWELS, compose, disassemble, keyForJamo, vowelShape } from '../lib/jamo';
import { speak } from '../lib/speak';
import { useLang } from '../lib/i18n';

export function BuildPage() {
  const { t } = useLang();
  const [ini, setIni] = useState('ㄱ');
  const [vow, setVow] = useState('ㅏ');
  const [fin, setFin] = useState('');
  const syl = compose(ini, vow, fin);
  const shape = vowelShape(vow);
  const keys = disassemble(syl).map((j) => {
    const k = keyForJamo(j);
    return k ? `${k.shift ? 'Shift+' : ''}${k.key.toUpperCase()}` : j;
  });

  const rule = shape === 'side' ? t('ruleSide') : shape === 'below' ? t('ruleBelow') : t('ruleMixed');

  return (
    <>
      <p className="kicker">STEP 2</p>
      <h1>{t('buildTitle')}</h1>
      <p className="lead">{t('buildLead')}</p>

      <section className="card build" aria-live="polite">
        <div className={`blk blk-${shape} ${fin ? 'has-final' : ''}`} aria-hidden="true">
          <span className="p-i" lang="ko">{ini}</span>
          <span className="p-v" lang="ko">{vow}</span>
          {fin && <span className="p-f" lang="ko">{fin}</span>}
        </div>
        <div className="eq" lang="ko">
          {ini} + {vow}{fin ? ` + ${fin}` : ''} = <button className="syl" onClick={() => speak(syl)} aria-label={`${syl}`}>{syl}</button>
        </div>
        <p className="muted small">{rule}{fin ? ` ${t('ruleFinal')}` : ''}{ini === 'ㅇ' ? ` ${t('ruleSilent')}` : ''}</p>
        <p className="muted small">{t('keysToPress')}: <b>{keys.join(' → ')}</b></p>
        <p className="row" style={{ justifyContent: 'center' }}>
          <button className="btn ghost" onClick={() => speak(syl)}>🔊 {t('listen')}</button>
        </p>
      </section>

      <Picker title={t('initial')} items={INITIALS} value={ini} onPick={setIni} nameOf={(c) => JAMO_NAMES[c]?.ko} />
      <Picker title={t('vowel')} items={VOWELS} value={vow} onPick={setVow} vowel />
      <Picker title={t('final')} items={['', ...FINALS.slice(1)]} value={fin} onPick={setFin} emptyLabel={t('noFinal')} />
    </>
  );
}

function Picker({ title, items, value, onPick, nameOf, vowel, emptyLabel }: {
  title: string; items: string[]; value: string; onPick: (v: string) => void;
  nameOf?: (c: string) => string | undefined; vowel?: boolean; emptyLabel?: string;
}) {
  return (
    <section style={{ marginTop: 16 }}>
      <h2>{title}</h2>
      <div className="chips" role="group" aria-label={title}>
        {items.map((c) => (
          <button
            key={c || 'none'}
            type="button"
            className={`chip ${vowel ? 'vow' : ''}`}
            aria-pressed={value === c}
            title={nameOf?.(c)}
            onClick={() => onPick(c)}
            lang="ko"
          >
            {c || emptyLabel}
          </button>
        ))}
      </div>
    </section>
  );
}
