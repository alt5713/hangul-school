import { useState } from 'react';
import { FINALS, INITIALS, JAMO_NAMES, VOWELS, compose, disassemble, keyForJamo, vowelShape } from '../lib/jamo';
import { speak } from '../lib/speak';
import { useLang } from '../lib/i18n';

interface Props {
  initials?: string[];
  vowels?: string[];
  /** '' = no final. */
  finals?: string[];
}

export function Builder({ initials = INITIALS, vowels = VOWELS, finals = ['', ...FINALS.slice(1)] }: Props) {
  const { t } = useLang();
  const [ini, setIni] = useState(initials.includes('ㄱ') ? 'ㄱ' : initials[0]);
  const [vow, setVow] = useState(vowels[0]);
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
      <section className="card build" aria-live="polite">
        <div className={`blk blk-${shape} ${fin ? 'has-final' : ''}`} aria-hidden="true">
          <span className="p-i" lang="ko">{ini}</span>
          <span className="p-v" lang="ko">{vow}</span>
          {fin && <span className="p-f" lang="ko">{fin}</span>}
        </div>
        <div className="eq" lang="ko">
          {ini} + {vow}{fin ? ` + ${fin}` : ''} ={' '}
          <button className="syl" onClick={() => speak(syl)} aria-label={syl}>{syl}</button>
        </div>
        <p className="muted small">{rule}{fin ? ` ${t('ruleFinal')}` : ''}{ini === 'ㅇ' ? ` ${t('ruleSilent')}` : ''}</p>
        <p className="muted small">{t('keysToPress')}: <b>{keys.join(' → ')}</b></p>
        <p className="row" style={{ justifyContent: 'center' }}>
          <button className="btn ghost" onClick={() => speak(syl)}>🔊 {t('listen')}</button>
        </p>
      </section>
      <Picker title={t('initial')} items={initials} value={ini} onPick={setIni} nameOf={(c) => JAMO_NAMES[c]?.ko} />
      <Picker title={t('vowel')} items={vowels} value={vow} onPick={setVow} vowel />
      {finals.length > 1 && <Picker title={t('final')} items={finals} value={fin} onPick={setFin} emptyLabel={t('noFinal')} />}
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
          <button key={c || 'none'} type="button" className={`chip ${vowel ? 'vow' : ''}`} aria-pressed={value === c}
            title={nameOf?.(c)} onClick={() => onPick(c)} lang="ko">
            {c || emptyLabel}
          </button>
        ))}
      </div>
    </section>
  );
}
