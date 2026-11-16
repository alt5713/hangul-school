import { useState } from 'react';
import { getUnit, stepTitle, type StepId } from '../data/curriculum';
import { clearProgress, loadSettings, saveSettings } from '../lib/progress';
import { useLang, loc } from '../lib/i18n';
import { clearResults, clearTopik, loadProfile, loadResults, loadTopik, resultsToCsv, saveProfile } from '../lib/storage';
import { topikCsvRow } from '../lib/topik';

export function ClassPage() {
  const { t, lang } = useLang();
  const [profile, setProfile] = useState(loadProfile);
  const [results, setResults] = useState(loadResults);
  const [topik, setTopik] = useState(loadTopik);
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState(loadSettings);
  const label = (id: string) => {
    const [u, st] = id.split('/');
    const unit = getUnit(u);
    return unit && st ? `${unit.no}. ${loc(unit.title, lang)} · ${loc(stepTitle(unit, st as StepId), lang)}` : id;
  };

  function exportCsv() {
    const blob = new Blob(['﻿' + resultsToCsv(profile, results, topik.map((r) => topikCsvRow(profile, r)))], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hangul-results-${profile.classCode || 'class'}-${profile.name || 'student'}.csv`.replace(/[^\w.\-가-힣]/g, '_');
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <h1>{t('classTitle')}</h1>
      <p className="lead">{t('classLead')}</p>

      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault();
          saveProfile(profile);
          setSaved(true);
          setTimeout(() => setSaved(false), 1500);
        }}
      >
        <label>
          {t('name')}
          <input value={profile.name} maxLength={40} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
        </label>
        <label>
          {t('classCode')}
          <input value={profile.classCode} maxLength={20} onChange={(e) => setProfile({ ...profile, classCode: e.target.value })} />
        </label>
        <button className="btn primary" type="submit">{saved ? `✓ ${t('saved')}` : t('save')}</button>
      </form>

      <h2>{t('myResults')}</h2>
      {results.length === 0 && topik.length === 0 ? (
        <p className="muted">{t('noResults')}</p>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>{t('navLessons')}</th><th>{t('speed')}</th><th>{t('accuracy')}</th><th>★</th></tr>
              </thead>
              <tbody>
                {results.slice().reverse().slice(0, 30).map((r, i) => (
                  <tr key={i}>
                    <td>{new Date(r.date).toLocaleDateString()}</td>
                    <td>{label(r.lessonId)}</td>
                    <td>{r.speed}</td>
                    <td>{r.accuracy}%</td>
                    <td>{r.stars}</td>
                  </tr>
                ))}
                {topik.slice().reverse().slice(0, 10).map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.date).toLocaleDateString()}</td>
                    <td>TOPIK Writing · {r.itemId}</td>
                    <td>{r.cpm}</td>
                    <td>{r.chars} {lang === 'ko' ? '자' : 'chars'}</td>
                    <td>{r.metTarget ? '✓' : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="row">
            <button className="btn primary" onClick={exportCsv}>{t('exportCsv')}</button>
            <button
              className="btn ghost"
              onClick={() => {
                if (confirm(t('confirmClear'))) {
                  clearResults();
                  clearTopik();
                  clearProgress();
                  setResults([]);
                  setTopik([]);
                }
              }}
            >
              {t('clear')}
            </button>
          </p>
        </>
      )}

      <section className="card" style={{ marginTop: 24 }}>
        <h2>{t('teacherTitle')}</h2>
        <p className="muted">{t('teacherBody')}</p>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.unlockAll}
            onChange={(e) => {
              const n = { unlockAll: e.target.checked };
              saveSettings(n);
              setSettings(n);
            }}
          />
          {lang === 'ko' ? '모든 유닛 열기 (교사·복습용, 이 기기에만 적용)' : 'Unlock all units (for instructors or review; this device only)'}
        </label>
      </section>
    </>
  );
}
