import { useState, type ReactNode } from 'react';
import type { PracticeSet } from '../data/curriculum';
import type { Result } from '../lib/storage';
import { useLang } from '../lib/i18n';
import { Practice } from './Practice';

interface Props {
  set: PracticeSet;
  showRoman: boolean;
  showKeyboard?: boolean;
  /** Minimum accuracy to pass (undefined = always passes). */
  passAcc?: number;
  onResult: (r: Result, passed: boolean) => void;
  next?: ReactNode;
}

export function PracticeRunner({ set, showRoman, showKeyboard, passAcc, onResult, next }: Props) {
  const { t, lang } = useLang();
  const L = (en: string, ko: string) => (lang === 'ko' ? ko : en);
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  const passed = result ? passAcc === undefined || result.accuracy >= passAcc : false;

  if (result)
    return (
      <section className="card result" aria-live="polite">
        <h2>{passed ? t('done') : L('Almost there', '조금만 더!')}</h2>
        <p className="stars" aria-label={`${result.stars} / 3`}>{'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</p>
        <p>{t('speed')}: <b>{result.speed}</b> · {t('accuracy')}: <b>{result.accuracy}%</b> · {t('time')}: <b>{result.seconds}s</b></p>
        {passAcc !== undefined && (
          <p className={passed ? 'ok-text' : 'err'}>
            {passed ? L(`Passed (${passAcc}% needed). Next unit unlocked.`, `통과 (기준 ${passAcc}%). 다음 유닛이 열렸어요.`) : L(`You need ${passAcc}% accuracy to pass. Slow down and try again.`, `통과하려면 정확도 ${passAcc}%가 필요해요. 천천히 다시 해 봐요.`)}
          </p>
        )}
        <p className="row">
          <button className="btn ghost" onClick={() => { setResult(null); setRound(round + 1); }}>{t('retry')}</button>
          {(passed || passAcc === undefined) && next}
        </p>
      </section>
    );

  return (
    <Practice
      key={round}
      lesson={set}
      showRoman={showRoman}
      showKeyboard={showKeyboard}
      onDone={(r) => {
        setResult(r);
        onResult(r, passAcc === undefined || r.accuracy >= passAcc);
      }}
    />
  );
}
