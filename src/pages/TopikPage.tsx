import { useEffect, useMemo, useRef, useState } from 'react';
import { UNITS } from '../data/curriculum';
import { TOPIK_ITEMS, TYPE_INFO, getTopikItem, type ChartData, type TopikItem, type TopikType } from '../data/topikWriting';
import { isUnitComplete, loadProgress } from '../lib/progress';
import { saveTopik } from '../lib/storage';
import {
  DURATIONS_MIN, KEYBOARD_CHECK_TEXT, buildResult, countChars, formatClock, isExpired, keyboardCheckState, rangeStatus, remainingMs, type TopikResult,
} from '../lib/topik';

const B = (en: string, ko: string) => `${en} · ${ko}`;
const BLANKS = ['㉠', '㉡'];

function Chart({ data }: { data: ChartData }) {
  if (data.kind === 'table')
    return (
      <div className="table-wrap">
        <table>
          <caption>{data.title} ({data.unit})</caption>
          <thead><tr><th scope="col"> </th>{data.cols?.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{data.rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th>{r.values.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    );
  const max = Math.max(...data.rows.map((r) => r.values[0]));
  const w = 320, rowH = 34, h = data.rows.length * rowH + 8;
  return (
    <figure style={{ margin: 0 }}>
      <figcaption className="small" lang="ko"><b>{data.title}</b></figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={data.title + ': ' + data.rows.map((r) => `${r.label} ${r.values[0]}${data.unit}`).join(', ')} style={{ width: '100%', maxWidth: 480 }}>
        {data.rows.map((r, i) => {
          const bw = (r.values[0] / max) * 150;
          return (
            <g key={r.label} transform={`translate(0 ${i * rowH + 4})`}>
              <text x="0" y="20" fontSize="13" fill="currentColor">{r.label}</text>
              <rect x="100" y="6" width={bw} height="20" rx="4" fill="var(--accent2)" />
              <text x={106 + bw} y="21" fontSize="13" fill="currentColor">{r.values[0]}{data.unit}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function Passage({ item }: { item: TopikItem }) {
  const parts = (item.passage ?? '').split(/\{(\d)\}/);
  return (
    <p lang="ko" className="passage">
      {parts.map((p, i) => (i % 2 === 1 ? <b key={i} className="blank">{BLANKS[Number(p) - 1]}</b> : <span key={i}>{p}</span>))}
    </p>
  );
}

function Count({ text, range }: { text: string; range?: [number, number] }) {
  const c = countChars(text);
  const st = range ? rangeStatus(c.withSpaces, range) : null;
  const cls = st === 'within' ? 'ok-text' : st === 'over' ? 'err' : st === 'under' ? 'cnt-under' : 'muted';
  return (
    <p className={`small ${cls}`} role="status" aria-live="off">
      {c.withSpaces} {B('characters with spaces', '공백 포함')} · {c.withoutSpaces} {B('without spaces', '공백 제외')}
      {range && ` · ${B('Target', '목표')} ${range[0]}–${range[1]} ${st === 'under' ? B('(too short)', '(부족)') : st === 'over' ? B('(too long)', '(초과)') : '✓'}`}
    </p>
  );
}

const fieldProps = { 'data-typing-sound': true, spellCheck: false, autoComplete: 'off', autoCorrect: 'off', autoCapitalize: 'off', lang: 'ko' } as const;

export function TopikPage() {
  const [stage, setStage] = useState<'menu' | 'keys' | 'exam' | 'result'>('menu');
  const [itemId, setItemId] = useState<string | null>(null);
  const [limitMin, setLimitMin] = useState<number>(50);
  const [kb, setKb] = useState('');
  const [answers, setAnswers] = useState<string[]>([]);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState<TopikResult | null>(null);
  const startRef = useRef(0);
  const deadline = useRef(0);
  const submitted = useRef(false);

  const item = itemId ? getTopikItem(itemId) : undefined;
  const level4Done = useMemo(() => {
    const p = loadProgress();
    return UNITS.filter((u) => u.level === 4).every((u) => isUnitComplete(p, u));
  }, []);

  function submit(timedOut: boolean) {
    if (!item || submitted.current) return;
    submitted.current = true;
    const seconds = Math.min(limitMin * 60, Math.round((Date.now() - startRef.current) / 1000));
    const r = buildResult({ itemId: item.id, type: item.type, answers, range: item.range, seconds, timedOut, limitMin });
    saveTopik(r);
    setResult(r);
    setStage('result');
  }

  function startExam() {
    if (!item) return;
    submitted.current = false;
    setAnswers(item.type === 'fill' ? ['', ''] : ['']);
    startRef.current = Date.now();
    deadline.current = startRef.current + limitMin * 60000;
    setNow(Date.now());
    setStage('exam');
  }

  useEffect(() => {
    if (stage !== 'exam') return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (isExpired(deadline.current, t)) submit(true);
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, item, answers]);

  const kbState = keyboardCheckState(kb);
  const left = remainingMs(deadline.current, now);

  const disclaimer = (
    <p className="muted small" style={{ marginTop: 32 }}>
      Practice mode inspired by the TOPIK IBT format. Not affiliated with NIIED. No score prediction.
      <br />
      <span lang="ko">TOPIK IBT 형식에서 영감을 받은 연습 모드입니다. 국립국제교육원과 관련이 없으며 점수를 예측하지 않습니다.</span>
    </p>
  );

  if (stage === 'menu' || !item)
    return (
      <>
        <p className="kicker">STARROAD · TOPIK WRITING</p>
        <h1>TOPIK Writing <span lang="ko" className="muted" style={{ fontSize: '0.6em' }}>쓰기 연습</span></h1>
        <p className="lead">{B('Practice typing Korean writing answers in a timed, exam-like screen.', '시험처럼 시간을 재고 한글로 직접 입력하는 쓰기 연습이에요.')}</p>
        <p className="small">
          <span className="sr-badge">{level4Done ? `✓ ${B('You finished Level 4: recommended', '4단계를 마쳤어요: 추천')}` : B('Recommended after Level 4', '4단계를 마친 뒤 추천')}</span>{' '}
          <span className="muted">{B('Not locked: try it any time.', '잠겨 있지 않아요. 언제든 해 볼 수 있어요.')}</span>
        </p>

        <section className="card form">
          <label>
            {B('Time limit', '제한 시간')}
            <select value={limitMin} onChange={(e) => setLimitMin(Number(e.target.value))}>
              {DURATIONS_MIN.map((m) => <option key={m} value={m}>{m} {B('min', '분')}{m === 50 ? ` (${B('default', '기본')})` : ''}</option>)}
            </select>
          </label>
        </section>

        {(Object.keys(TYPE_INFO) as TopikType[]).map((ty) => (
          <section key={ty}>
            <h2>{TYPE_INFO[ty].en} <span lang="ko" className="muted" style={{ fontSize: '0.7em' }}>{TYPE_INFO[ty].ko}</span></h2>
            <ul className="hub-grid">
              {TOPIK_ITEMS.filter((i) => i.type === ty).map((i) => (
                <li key={i.id}>
                  <button className="hub-card" style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }} onClick={() => { setItemId(i.id); setKb(''); setStage('keys'); }}>
                    <h2 lang="ko">{i.title.ko}</h2>
                    <p>{i.title.en}</p>
                    <span className="sr-badge">{i.range ? `${i.range[0]}–${i.range[1]}${B('', '자').trim()}` : B('2 blanks', '빈칸 2개')}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {disclaimer}
      </>
    );

  if (stage === 'keys')
    return (
      <>
        <p className="sr-crumb"><a href="#/topik" onClick={(e) => { e.preventDefault(); setStage('menu'); }}>← TOPIK Writing</a></p>
        <h1>{B('Keyboard check', '키보드 확인')}</h1>
        <p className="lead">{B('Switch your input to Korean and type the phrase below. Blue means it matches; red means a wrong key.', '입력 언어를 한국어로 바꾸고 아래 말을 입력하세요. 파란색이면 맞고, 빨간색이면 틀린 거예요.')}</p>
        <section className="card" style={{ textAlign: 'center' }}>
          <p lang="ko" style={{ fontSize: 28, fontWeight: 700, margin: 0 }}>{KEYBOARD_CHECK_TEXT}</p>
          <input
            {...fieldProps}
            className="p-input"
            value={kb}
            onChange={(e) => setKb(e.target.value)}
            aria-label={B('Type the phrase', '문구를 입력하세요')}
            data-state={kbState}
            style={{ borderColor: kbState === 'done' ? '#1d4ed8' : kbState === 'bad' ? 'var(--bad)' : undefined, color: kbState === 'done' ? '#1d4ed8' : kbState === 'bad' ? 'var(--bad)' : undefined }}
          />
          <p role="status" className={kbState === 'done' ? 'small' : kbState === 'bad' ? 'err small' : 'muted small'} style={kbState === 'done' ? { color: '#1d4ed8', fontWeight: 600 } : undefined}>
            {kbState === 'done' ? `✓ ${B('Your keyboard works.', '키보드가 잘 입력돼요.')}` : kbState === 'bad' ? B('Not matching. Check the input language and try again.', '맞지 않아요. 입력 언어를 확인하고 다시 해 보세요.') : ' '}
          </p>
        </section>
        <p className="row">
          <button className="btn primary" disabled={kbState !== 'done'} onClick={startExam}>{B('Start', '시작')} ({limitMin} {B('min', '분')})</button>
          <button className="btn ghost" onClick={startExam}>{B('Skip check', '확인 건너뛰기')}</button>
        </p>
        {disclaimer}
      </>
    );

  if (stage === 'result' && result) {
    return (
      <>
        <h1>{B('Result', '결과')}</h1>
        <section className="card result" aria-live="polite">
          {result.timedOut && <p className="err">{B('Time is up. Your answer was submitted automatically.', '시간이 끝나 자동으로 제출되었어요.')}</p>}
          <p>{B('Characters', '글자 수')}: <b>{result.chars}</b> {B('with spaces', '공백 포함')} · <b>{result.charsNoSpaces}</b> {B('without', '공백 제외')}</p>
          <p>{B('Time used', '걸린 시간')}: <b>{Math.floor(result.seconds / 60)}:{String(result.seconds % 60).padStart(2, '0')}</b> / {result.limitMin}:00</p>
          <p>{B('Typing speed', '분당 타수')}: <b>{result.cpm}</b> {B('keystrokes/min (Hangul jamo)', '자모/분')}</p>
          <p className={result.metTarget ? 'ok-text' : 'err'}>
            {item.range
              ? result.metTarget ? `✓ ${B('Length target met', '목표 글자 수를 채웠어요')} (${item.range[0]}–${item.range[1]})` : `${B('Length target not met', '목표 글자 수에 맞지 않아요')} (${item.range[0]}–${item.range[1]})`
              : result.metTarget ? `✓ ${B('Both blanks answered', '빈칸 두 곳을 모두 썼어요')}` : B('Some blanks are empty or very short', '비어 있거나 너무 짧은 빈칸이 있어요')}
          </p>
          <p className="muted small">{B('This is not a score. Compare your answer with the model below.', '점수가 아니에요. 아래 모범 답안과 비교해 보세요.')}</p>
        </section>
        <details className="card" open>
          <summary><b>{B('Model answer', '모범 답안')}</b></summary>
          {item.model.map((m, i) => (
            <p key={i} lang="ko" style={{ whiteSpace: 'pre-wrap' }}>{item.type === 'fill' ? `${BLANKS[i]} ${m}` : m}</p>
          ))}
        </details>
        <details className="card">
          <summary><b>{B('Your answer', '내 답안')}</b></summary>
          {answers.map((a, i) => <p key={i} lang="ko" style={{ whiteSpace: 'pre-wrap' }}>{item.type === 'fill' ? `${BLANKS[i]} ${a}` : a}</p>)}
        </details>
        <p className="row">
          <button className="btn primary" onClick={() => setStage('keys')}>{B('Try again', '다시 하기')}</button>
          <button className="btn ghost" onClick={() => setStage('menu')}>{B('Other questions', '다른 문제')}</button>
          <a className="btn ghost" href="#/class">{B('My Class (CSV)', '내 수업(CSV)')}</a>
        </p>
        {disclaimer}
      </>
    );
  }

  // exam
  const low = left <= 60000;
  return (
    <>
      <div className="topik-bar" role="timer" aria-label={B('Time left', '남은 시간')}>
        <span className={low ? 'err' : ''} style={{ fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 700 }}>⏱ {formatClock(left)}</span>
        <button className="btn primary sm" onClick={() => submit(false)}>{B('Submit', '제출')}</button>
      </div>
      <h1 lang="ko" style={{ fontSize: 22 }}>{item.title.ko}</h1>
      <section className="card">
        <p lang="ko"><b>{item.prompt}</b></p>
        {item.conditions && <ul lang="ko">{item.conditions.map((c) => <li key={c}>{c}</li>)}</ul>}
        {item.type === 'fill' && <Passage item={item} />}
        {item.chart && <Chart data={item.chart} />}
      </section>
      {item.type === 'fill'
        ? [0, 1].map((i) => (
            <label key={i} className="topik-field">
              <b lang="ko">{BLANKS[i]}</b>
              <textarea {...fieldProps} rows={2} value={answers[i] ?? ''} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} aria-label={`${BLANKS[i]}`} />
              <Count text={answers[i] ?? ''} />
            </label>
          ))
        : (
            <label className="topik-field">
              <textarea {...fieldProps} rows={item.type === 'essay' ? 14 : 9} value={answers[0] ?? ''} onChange={(e) => setAnswers([e.target.value])} aria-label={B('Answer', '답안')} />
              <Count text={answers[0] ?? ''} range={item.range} />
            </label>
          )}
      {disclaimer}
    </>
  );
}
