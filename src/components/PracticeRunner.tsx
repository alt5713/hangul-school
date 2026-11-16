import { useState, type ReactNode } from 'react';
import type { PracticeSet } from '../data/curriculum';
import type { Result } from '../lib/storage';
import { useLang, tr, loc, trf } from '../lib/i18n';
import { awardResult, type Award } from '../lib/award';
import { reportRound } from '../lib/classApi';
import { LEVEL_TITLES } from '../lib/level';
import { Practice } from './Practice';
import { cpm } from '../lib/score';
import { FinaleFX } from './KeystrokeFX';

interface Props {
  set: PracticeSet;
  showRoman: boolean;
  showAssembly?: boolean;
  showKeyboard?: boolean;
  /** Minimum accuracy to pass (undefined = always passes). */
  passAcc?: number;
  onResult: (r: Result, passed: boolean) => void;
  next?: ReactNode;
}

export function PracticeRunner({ set, showRoman, showAssembly, showKeyboard, passAcc, onResult, next }: Props) {
  const { t, lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  const [award, setAward] = useState<Award | null>(null);
  const [sent, setSent] = useState<'sent' | 'skipped' | 'failed'>('skipped');
  const passed = result ? passAcc === undefined || result.accuracy >= passAcc : false;

  if (result)
    return (
      <section className="card result" aria-live="polite">
        {passed && <FinaleFX />}
        <h2>{passed ? t('done') : L('Almost there', '조금만 더!')}</h2>
        <p className="stars" aria-label={`${result.stars} / 3`}>{'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</p>
        <p>{t('speed')}: <b>{result.speed}</b> WPM · <b>{cpm(result.jamo ?? 0, result.seconds)}</b> {L('keystrokes/min', '타/분')} · {t('accuracy')}: <b>{result.accuracy}%</b> · {t('time')}: <b>{result.seconds}s</b> · {t('combo')}: <b>{result.maxCombo ?? 0}</b></p>
        {award && (
          <p className={award.leveledUp ? 'ok-text levelup' : 'muted'} role="status">
            +{award.gained} XP · Lv {award.after.level} {loc(LEVEL_TITLES[award.after.level - 1], lang)}
            {award.leveledUp && ` — ${L('Level up!', '레벨 업!')}`}
            {award.newBest && ` · ${L('New best speed!', '최고 속도 갱신!')}`}
            {award.streak > 1 && ` · 🔥 ${award.streak}${L(' days', '일 연속')}`}
          </p>
        )}
        {sent !== 'skipped' && (
          <p className={sent === 'sent' ? 'ok-text small' : 'err small'} role="status">
            {sent === 'sent' ? L('Sent to your class.', '우리 반에 기록을 보냈어요.') : L('Could not reach the class server. Your result is saved on this device.', '반 서버에 연결하지 못했어요. 결과는 이 기기에 저장돼요.')}
          </p>
        )}
        {passAcc !== undefined && (
          <p className={passed ? 'ok-text' : 'err'}>
            {passed ? trf(lang, 'Passed ({pct}% needed). Next unit unlocked.', '통과 (기준 {pct}%). 다음 유닛이 열렸어요.', { pct: passAcc }) : trf(lang, 'You need {pct}% accuracy to pass. Slow down and try again.', '통과하려면 정확도 {pct}%가 필요해요. 천천히 다시 해 봐요.', { pct: passAcc })}
          </p>
        )}
        <p className="row">
          <button className="btn ghost" onClick={() => { setResult(null); setAward(null); setSent('skipped'); setRound(round + 1); }}>{t('retry')}</button>
          {(passed || passAcc === undefined) && next}
        </p>
      </section>
    );

  return (
    <Practice
      key={round}
      lesson={set}
      showRoman={showRoman}
      showAssembly={showAssembly}
      showKeyboard={showKeyboard}
      onDone={(r) => {
        setAward(awardResult(r));
        reportRound(r).then(setSent);
        setResult(r);
        onResult(r, passAcc === undefined || r.accuracy >= passAcc);
      }}
    />
  );
}
