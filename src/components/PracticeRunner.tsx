import { useState, type ReactNode } from 'react';
import type { PracticeSet } from '../data/types';
import type { Mode, Result } from '../lib/storage';
import { useLang, tr, loc, trf } from '../lib/i18n';
import { awardResult, type Award } from '../lib/award';
import { reportRound } from '../lib/classApi';
import { recordKeys, type KeyStats } from '../lib/game';
import { LEVEL_TITLES } from '../lib/level';
import { Practice } from './Practice';
import { FinaleFX } from './KeystrokeFX';

interface Props {
  /** The items, or a function of the retry number (drills reshuffle on every retry). */
  set: PracticeSet | ((round: number) => PracticeSet);
  mode: Mode;
  guide?: boolean;
  preview?: number;
  /** Pass marks (drill stages). Without them every finished round counts as done. */
  pass?: { minAcc: number; minCpm: number };
  /** Key-position stage id, sent to the class with the round. */
  stageId?: string;
  onResult?: (r: Result, passed: boolean) => void;
  /** Shown after a passed (or unmarked) round, e.g. the next stage button. */
  next?: ReactNode;
}

export function PracticeRunner({ set, mode, guide, preview, pass, stageId, onResult, next }: Props) {
  const { t, lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  const [award, setAward] = useState<Award | null>(null);
  const [sent, setSent] = useState<'sent' | 'skipped' | 'failed'>('skipped');
  const passed = result ? !pass || (result.accuracy >= pass.minAcc && (result.cpm ?? 0) >= pass.minCpm) : false;

  if (result)
    return (
      <section className="card result" aria-live="polite" data-testid="result">
        {passed && <FinaleFX />}
        <h2>{pass ? (passed ? L('Stage passed!', '단계 통과!') : L('Almost there', '조금만 더!')) : t('done')}</h2>
        <p className="result-line" data-testid="result-line">
          <span><span className="muted small">{L('Speed', '타수')}</span> <b>{result.cpm}</b> {L('keys/min', '타/분')}</span>
          <span><span className="muted small">{t('accuracy')}</span> <b>{result.accuracy}%</b></span>
          <span><span className="muted small">{t('time')}</span> <b>{result.seconds}s</b></span>
        </p>
        {pass && (
          <p className={passed ? 'ok-text' : 'err'}>
            {passed
              ? trf(lang, 'Passed: {acc}%+ accuracy and {cpm}+ keys/min.', '통과: 정확도 {acc}% 이상, {cpm}타/분 이상.', { acc: pass.minAcc, cpm: pass.minCpm })
              : trf(lang, 'To pass you need {acc}% accuracy and {cpm} keys/min. Keep your eyes on the screen and try again.', '통과하려면 정확도 {acc}%, {cpm}타/분이 필요해요. 화면을 보면서 다시 해 봐요.', { acc: pass.minAcc, cpm: pass.minCpm })}
          </p>
        )}
        {award && (
          <p className={award.leveledUp ? 'ok-text levelup' : 'muted small'} role="status">
            +{award.gained} XP · Lv {award.after.level} {loc(LEVEL_TITLES[award.after.level - 1], lang)}
            {award.leveledUp && ` — ${L('Level up!', '레벨 업!')}`}
            {award.newBest && ` · ${L('New personal best!', '개인 최고 기록!')}`}
            {award.streak > 1 && ` · 🔥 ${award.streak}${L(' days', '일 연속')}`}
          </p>
        )}
        {sent !== 'skipped' && (
          <p className={sent === 'sent' ? 'ok-text small' : 'err small'} role="status">
            {sent === 'sent' ? L('Sent to your class.', '우리 반에 기록을 보냈어요.') : L('Could not reach the class server. Your result is saved on this device.', '반 서버에 연결하지 못했어요. 결과는 이 기기에 저장돼요.')}
          </p>
        )}
        <p className="row">
          {passed && next}
          <button className={passed && next ? 'btn ghost' : 'btn primary'} onClick={() => { setResult(null); setAward(null); setSent('skipped'); setRound(round + 1); }}>{t('retry')}</button>
        </p>
      </section>
    );

  return (
    <Practice
      key={round}
      lesson={typeof set === 'function' ? set(round) : set}
      mode={mode}
      guide={guide}
      preview={preview}
      onDone={(r: Result, keys: KeyStats) => {
        recordKeys(keys);
        setAward(awardResult(r));
        reportRound(r, { stageId, keys }).then(setSent);
        setResult(r);
        onResult?.(r, !pass || (r.accuracy >= pass.minAcc && (r.cpm ?? 0) >= pass.minCpm));
      }}
    />
  );
}
