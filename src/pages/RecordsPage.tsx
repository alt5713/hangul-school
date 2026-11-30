import { useState } from 'react';
import { STAGES, getStage } from '../data/stages';
import { KIND_LABEL, getText } from '../data/texts';
import { getBeautiful } from '../data/beautiful';
import { LevelCard } from '../components/LevelCard';
import { Keyboard } from '../components/Keyboard';
import { clearDrill, loadDrill, loadSettings, saveSettings } from '../lib/drill';
import { FINGERS, FINGER_IDS, byFinger } from '../lib/fingers';
import { heatMap, loadGame } from '../lib/game';
import { bestCpm, clearResults, loadResults, resultCpm, resultsToCsv } from '../lib/storage';
import { useLang, tr, loc } from '../lib/i18n';
import type { Lang } from '../lib/lang';

export function lessonLabel(id: string, lang: Lang) {
  const [kind, sid] = id.split('/');
  if (kind === 'drill') {
    const s = getStage(sid);
    if (s) return `${tr(lang, 'Keys', '자리')} ${s.no}. ${loc(s.title, lang)}`;
  }
  const bs = kind === 'beautiful' ? getBeautiful(sid) : undefined;
  if (bs) return `${tr(lang, 'Beautiful Korean words', '낯설고 예쁜 우리말')} · ${loc(bs.title, lang)}`;
  const t = getText(kind, sid);
  if (t) return `${loc(KIND_LABEL[t.kind], lang)} · ${loc(t.title, lang)}`;
  return tr(lang, 'Earlier course', '이전 코스 기록');
}

export function RecordsPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [results, setResults] = useState(loadResults);
  const [drill, setDrill] = useState(loadDrill);
  const [settings, setSettings] = useState(loadSettings);
  const game = loadGame();
  const fingers = byFinger(game.mastery);
  const best = bestCpm(results);
  const last = results[results.length - 1];

  function exportCsv() {
    const blob = new Blob(['﻿' + resultsToCsv(results)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hangul-typing-records.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <p className="kicker">{L('MY RECORDS', '내 기록')}</p>
      <h1>{L('Speed and accuracy', '타수와 정확도')}</h1>
      <p className="lead">{L('Saved on this device. Speed = correct keys per minute. Accuracy = correct keys ÷ keys typed.', '이 기기에 저장돼요. 타수 = 1분에 맞게 친 키 수, 정확도 = 맞게 친 키 ÷ 친 키.')}</p>

      <dl className="stat-grid" data-testid="records-summary">
        <div><dt>{L('Best speed', '최고 타수')}</dt><dd>{best || '–'}</dd></div>
        <div><dt>{L('Last speed', '최근 타수')}</dt><dd>{last ? resultCpm(last) : '–'}</dd></div>
        <div><dt>{L('Last accuracy', '최근 정확도')}</dt><dd>{last ? `${last.accuracy}%` : '–'}</dd></div>
        <div><dt>{L('Rounds', '연습 횟수')}</dt><dd>{results.length}</dd></div>
      </dl>
      <LevelCard />

      <h2 style={{ marginTop: 20 }}>{L('Key-position stages', '자리 연습 단계별 최고')}</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>#</th><th>{L('Stage', '단계')}</th><th>{L('Best speed', '최고 타수')}</th><th>{L('Best accuracy', '최고 정확도')}</th><th>{L('Passed', '통과')}</th></tr></thead>
          <tbody>
            {STAGES.map((s) => {
              const r = drill[s.id];
              return (
                <tr key={s.id}>
                  <td>{s.no}</td><td lang="ko">{loc(s.title, lang)}</td>
                  <td>{r ? r.bestCpm : '–'}</td><td>{r ? `${r.bestAcc}%` : '–'}</td><td>{r?.passed ? '✓' : ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2>{L('Mistakes by finger', '손가락별 오타')}</h2>
      <section className="card">
        {FINGER_IDS.every((f) => fingers[f].ok + fingers[f].miss === 0) ? (
          <p className="muted">{L('Finish a round and your mistakes per finger appear here.', '한 판을 끝내면 손가락별 오타가 여기에 나와요.')}</p>
        ) : (
          <>
            <ul className="finger-bars" data-testid="finger-bars">
              {FINGER_IDS.filter((f) => f !== 'TH').map((f) => {
                const n = fingers[f].ok + fingers[f].miss;
                const pct = n ? Math.round((fingers[f].miss / n) * 1000) / 10 : 0;
                return (
                  <li key={f}>
                    <span className="fb-name">{loc(FINGERS[f].name, lang)}</span>
                    <span className="fb-bar"><span className={`f-${f}`} style={{ width: `${Math.min(100, pct * 4)}%` }} /></span>
                    <span className="fb-val">{n ? `${pct}%` : '–'}</span>
                  </li>
                );
              })}
            </ul>
            <p className="muted small">{L('Red keys below are the ones you miss most.', '아래 자판에서 빨간 키가 자주 틀리는 키예요.')}</p>
            <Keyboard heat={heatMap(game)} fingerColors={false} />
          </>
        )}
      </section>

      <h2>{L('Recent rounds', '최근 기록')}</h2>
      {results.length === 0 ? (
        <p className="muted">{L('No records yet. Finish a stage to see it here.', '아직 기록이 없어요. 한 단계를 끝내면 여기에 나와요.')}</p>
      ) : (
        <>
          <div className="table-wrap">
            <table data-testid="recent">
              <thead><tr><th>{L('Date', '날짜')}</th><th>{L('Practice', '연습')}</th><th>{L('Speed', '타수')}</th><th>{L('Accuracy', '정확도')}</th><th>{L('Time', '시간')}</th></tr></thead>
              <tbody>
                {results.slice().reverse().slice(0, 30).map((r, i) => (
                  <tr key={i}>
                    <td>{new Date(r.date).toLocaleDateString()}</td>
                    <td>{lessonLabel(r.lessonId, lang)}</td>
                    <td>{resultCpm(r)}</td>
                    <td>{r.accuracy}%</td>
                    <td>{r.seconds}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="row">
            <button className="btn ghost" onClick={exportCsv}>{L('Download my records (CSV)', '내 기록 CSV 받기')}</button>
            <button className="btn ghost" onClick={() => {
              if (confirm(L('Delete all records and stage progress on this device?', '이 기기의 기록과 자리 연습 진도를 모두 지울까요?'))) {
                clearResults(); clearDrill(); setResults([]); setDrill({});
              }
            }}>{L('Delete my records', '내 기록 지우기')}</button>
          </p>
        </>
      )}

      <section className="card" style={{ marginTop: 24 }}>
        <h2>{L('For instructors', '강사용')}</h2>
        <label className="check">
          <input type="checkbox" checked={settings.unlockAll} onChange={(e) => { const n = { unlockAll: e.target.checked }; saveSettings(n); setSettings(n); }} />
          {L('Open every stage on this device (for demonstrations)', '이 기기에서 모든 단계 열기 (시연용)')}
        </label>
      </section>
    </>
  );
}
