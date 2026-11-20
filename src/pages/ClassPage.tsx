import { useEffect, useMemo, useState } from 'react';
import { backendConfigured } from '../lib/backend';
import * as api from '../lib/classApi';
import { useLang, tr, loc, trf } from '../lib/i18n';
import type { Lang } from '../lib/lang';
import { STAGES } from '../data/stages';
import { FINGERS, type FingerId } from '../lib/fingers';
import { classAverage, inactive, memberBestCpm, rank, rosterToCsv, weakestFinger, weekKey, type Member, type RankMode } from '../lib/ranking';
import { ProBadge } from '../components/ProBadge';

type Row = Member & { lastActiveMs?: number };
type Tr = (en: string, ko: string) => string;
type Run = (f: () => Promise<unknown>) => Promise<void>;

const DAY = 86400000;
/** Sample rows shown only when no backend is configured. Labelled 예시 데이터 / sample data. */
const DEMO: Row[] = [
  ['Mina', 420, 3, 31.5, 97, 12, 190, 11, 168, 96, 0.4],
  ['Joon', 260, 3, 28, 92, 9, 120, 7, 132, 91, 1.2],
  ['Alex', 90, 1, 15, 84, 4, 90, 3, 66, 83, 2],
  ['Sora', 610, 4, 36, 95, 18, 0, 15, 190, 97, 9],
  ['Ben', 40, 1, 9.5, 71, 2, 40, 1, 41, 72, 0.1],
].map(([n, xp, level, bestSpeed, avgAccuracy, rounds, weeklyXp, stageNo, lastCpm, lastAccuracy, daysAgo], i) => ({
  uid: `demo${i}`, nickname: n as string, xp: xp as number, level: level as number, bestSpeed: bestSpeed as number,
  avgAccuracy: avgAccuracy as number, rounds: rounds as number, weeklyXp: weeklyXp as number, weekKey: weekKey(new Date()), hidden: false,
  stageNo: stageNo as number, stageId: STAGES[(stageNo as number) - 1].id, lastCpm: lastCpm as number, lastAccuracy: lastAccuracy as number,
  bestCpm: Math.max(lastCpm as number, Math.round((bestSpeed as number) * 50) / 10), lastActiveMs: Date.now() - (daysAgo as number) * DAY,
  fingerKeys: { L5: 80, L4: 90, L3: 100, L2: 160, R2: 150, R3: 90, R4: 80, R5: 40 },
  fingerMiss: { L5: 4 + i * 3, L4: 3 + i, L3: 2, L2: 5, R2: 4, R3: 2 + i, R4: 6 - i, R5: 3 + i },
}));

const msg = (e: any) => (e?.message ?? String(e)).replace(/^Firebase:\s*/, '').replace(/^functions\/[a-z-]+:\s*/i, '');

function ago(ms: number | undefined, lang: Lang) {
  if (!ms) return '–';
  const d = Math.floor((Date.now() - ms) / DAY);
  if (d <= 0) return tr(lang, 'today', '오늘');
  return trf(lang, '{n} days ago', '{n}일 전', { n: d });
}
const stageLabel = (m: Member, lang: Lang) => {
  const s = m.stageNo ? STAGES[m.stageNo - 1] : null;
  return s ? `${s.no}/${STAGES.length} ${loc(s.title, lang)}` : '–';
};

export function ClassPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  return (
    <>
      <p className="kicker">{L('CLASS', '반')}</p>
      <h1>{L('Your class', '우리 반')}</h1>
      <p className="lead">
        {L('Teachers create a class and share its 6-character code. Students join with a nickname; every finished round is sent to the class, and the teacher sees each student’s stage, speed and accuracy.', '강사가 반을 만들고 6자리 코드를 알려 주면 학생이 닉네임으로 가입해요. 연습을 마칠 때마다 기록이 반으로 가고, 강사는 학생별 단계·타수·정확도를 봐요.')}
      </p>
      {backendConfigured() ? <Live /> : <NotConfigured L={L} />}
    </>
  );
}

function NotConfigured({ L }: { L: Tr }) {
  return (
    <>
      <section className="card" role="note">
        <h2>{L('Class server is not connected here', '여기서는 반 서버가 연결되어 있지 않아요')}</h2>
        <p className="muted">{L('This copy of the app runs without the class server, so nothing you type is sent anywhere. Below is a preview with sample data.', '이 화면은 반 서버 없이 실행 중이라 입력한 내용이 어디에도 전송되지 않아요. 아래는 예시 데이터로 만든 미리보기예요.')}</p>
      </section>
      <h2>{L('Teacher dashboard (sample data)', '강사 대시보드 (예시 데이터)')}</h2>
      <TeacherDashboard rows={DEMO} L={L} sample />
      <h2 style={{ marginTop: 20 }}>{L('What students see (sample data)', '학생 화면 (예시 데이터)')}</h2>
      <Board rows={DEMO} L={L} viewerIsTeacher={false} />
    </>
  );
}

function Live() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [user, setUser] = useState<api.User | null | undefined>(undefined);
  const [classes, setClasses] = useState<api.ClassInfo[]>([]);
  const [active, setActive] = useState(api.getActiveClass());
  const [err, setErr] = useState('');

  useEffect(() => {
    let off = () => {};
    api.onUser(setUser).then((f) => (off = f)).catch((e) => { setErr(msg(e)); setUser(null); });
    return () => off();
  }, []);
  const refresh = (uid: string) => api.loadClasses(uid).then(setClasses).catch((e) => setErr(msg(e)));
  useEffect(() => { if (user) refresh(user.uid); else setClasses([]); }, [user?.uid]);

  const run: Run = async (fn) => {
    setErr('');
    try { await fn(); } catch (e) { setErr(msg(e)); }
  };
  const pick = (id: string) => { setActive(id); api.setActiveClass(id); };

  if (user === undefined) return <p className="muted" role="status">{L('Loading…', '불러오는 중…')}</p>;
  if (!user) return <SignIn L={L} run={run} err={err} />;

  const cls = classes.find((c) => c.id === active) ?? null;
  const owned = classes.filter((c) => c.ownerUid === user.uid).length;
  return (
    <>
      <p className="row small muted">
        {user.anonymous ? L('Guest', '게스트') : user.email}
        <button className="btn ghost sm" onClick={() => run(async () => { pick(''); await api.signOutUser(); })}>{L('Sign out', '로그아웃')}</button>
      </p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="hub-grid">
        <Join L={L} run={run} onDone={(id) => refresh(user.uid).then(() => pick(id))} />
        <Create L={L} user={user} owned={owned} run={run} onDone={(id) => refresh(user.uid).then(() => pick(id))} />
      </div>
      {classes.length > 0 && (
        <>
          <h2 style={{ marginTop: 16 }}>{L('My classes', '내 반')}</h2>
          <div className="chips" role="group" aria-label={L('My classes', '내 반')}>
            {classes.map((c) => (
              <button key={c.id} type="button" className="chip" aria-pressed={c.id === active} onClick={() => pick(c.id)}>{c.name}</button>
            ))}
          </div>
        </>
      )}
      {cls && <ClassView key={cls.id} cls={cls} user={user} run={run} onLeft={() => { pick(''); refresh(user.uid); }} L={L} />}
    </>
  );
}

function SignIn({ L, run, err }: { L: Tr; run: Run; err: string }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  return (
    <section className="card" aria-labelledby="si-h">
      <h2 id="si-h">{L('Sign in', '로그인')}</h2>
      <p className="muted small">{L('Students: continue as a guest with just a nickname. Teachers: use a Google or email account.', '학생은 닉네임만으로 게스트 참여할 수 있어요. 강사는 Google 또는 이메일 계정을 써요.')}</p>
      <p className="row">
        <button className="btn primary" type="button" onClick={() => run(api.signInGuest)} data-testid="guest">{L('Continue as guest (student)', '게스트로 계속 (학생)')}</button>
        <button className="btn ghost" type="button" onClick={() => run(api.signInWithGoogle)}>{L('Continue with Google', 'Google 계정으로 계속')}</button>
      </p>
      <form className="form" onSubmit={(e) => { e.preventDefault(); run(() => api.signIn(email, pw)); }}>
        <label>{L('Email (teachers, or students who want to keep progress)', '이메일 (강사, 또는 기록을 이어 가고 싶은 학생)')}
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="email" />
        </label>
        <label>{L('Password (6+ characters)', '비밀번호 (6자 이상)')}
          <input type="password" autoComplete="current-password" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} required data-testid="password" />
        </label>
        <p className="row">
          <button className="btn primary" type="submit">{L('Sign in', '로그인')}</button>
          <button className="btn ghost" type="button" onClick={() => run(() => api.signUp(email, pw))} data-testid="signup">{L('Create account', '계정 만들기')}</button>
        </p>
      </form>
      <p className="muted small">{L('A guest cannot create classes and may lose progress if browser data is cleared.', '게스트는 반을 만들 수 없고, 브라우저 데이터를 지우면 기록을 잃을 수 있어요.')}</p>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}

function Create({ L, user, owned, run, onDone }: { L: Tr; user: api.User; owned: number; run: Run; onDone: (id: string) => void }) {
  const [name, setName] = useState('');
  if (user.anonymous) return <div className="hub-card"><h2>{L('Create a class (teacher)', '반 만들기 (강사)')}</h2><p className="muted">{L('Teachers: sign in with a Google or email account to create a class.', '강사는 Google 또는 이메일 계정으로 로그인하면 반을 만들 수 있어요.')}</p></div>;
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api.createClass(name); setName(''); onDone(r.classId); }); }}>
      <h2>{L('Create a class (teacher)', '반 만들기 (강사)')}</h2>
      {owned >= 1 && <p className="small"><ProBadge /> {L('More than one class per teacher may become part of the institute plan.', '강사 한 명이 여러 반을 운영하는 기능은 기관 플랜에 들어갈 수 있어요.')}</p>}
      <label>{L('Class name', '반 이름')}<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required data-testid="class-name" /></label>
      <button className="btn primary" type="submit" data-testid="create-class">{L('Create', '만들기')}</button>
    </form>
  );
}

function Join({ L, run, onDone }: { L: Tr; run: Run; onDone: (id: string) => void }) {
  const [code, setCode] = useState('');
  const [nick, setNick] = useState('');
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api.joinClass(code, nick); setCode(''); onDone(r.classId); }); }}>
      <h2>{L('Join a class (student)', '반 가입 (학생)')}</h2>
      <label>{L('Class code', '반 코드')}<input value={code} maxLength={8} autoCapitalize="characters" onChange={(e) => setCode(e.target.value)} required data-testid="join-code" /></label>
      <label>{L('Nickname (shown to classmates, no real name needed)', '닉네임 (반 친구에게 보여요, 실명 필요 없음)')}<input value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} required data-testid="join-nick" /></label>
      <button className="btn primary" type="submit" data-testid="join">{L('Join', '가입')}</button>
    </form>
  );
}

function ClassView({ cls, user, run, onLeft, L }: { cls: api.ClassInfo; user: api.User; run: Run; onLeft: () => void; L: Tr }) {
  const { lang } = useLang();
  const isTeacher = cls.ownerUid === user.uid;
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    let off = () => {};
    api.watchMembers(cls.id, user.uid, isTeacher, setRows).then((f) => (off = f));
    return () => off();
  }, [cls.id, user.uid, isTeacher]);
  const me = rows.find((r) => r.uid === user.uid);

  return (
    <section aria-labelledby="cv-h" style={{ marginTop: 16 }}>
      <h2 id="cv-h">{cls.name}</h2>
      {isTeacher ? (
        <>
          <p className="card">{L('Class code', '반 코드')}: <b className="lvl-num" style={{ fontSize: 24, letterSpacing: 4 }} data-testid="class-code">{cls.code}</b> <span className="muted small">· {cls.memberCount} {L('students', '명')}</span></p>
          <TeacherDashboard rows={rows} L={L} />
        </>
      ) : (
        <>
          {me && (
            <dl className="stat-grid" data-testid="my-class-stats">
              <div><dt>{L('My stage', '내 단계')}</dt><dd className="small">{stageLabel(me, lang)}</dd></div>
              <div><dt>{L('Last speed', '최근 타수')}</dt><dd>{me.lastCpm ?? '–'}</dd></div>
              <div><dt>{L('Best speed', '최고 타수')}</dt><dd>{memberBestCpm(me)}</dd></div>
              <div><dt>{L('Rounds', '연습 횟수')}</dt><dd>{me.rounds}</dd></div>
            </dl>
          )}
          <Board rows={rows} L={L} viewerIsTeacher={false} selfUid={user.uid} />
          {me && (
            <p className="row">
              <label className="check">
                <input type="checkbox" checked={!me.hidden} onChange={(e) => run(() => api.setRankVisible(cls.id, e.target.checked))} />
                {L('Show me on the class leaderboard', '반 순위표에 나를 보여 주기')}
              </label>
              <button className="btn ghost sm" onClick={() => confirm(L('Leave this class? Your record in it is deleted.', '이 반에서 나갈까요? 이 반의 기록이 삭제돼요.')) && run(async () => { await api.leaveClass(cls.id); onLeft(); })}>{L('Leave class', '반 나가기')}</button>
            </p>
          )}
          <p className="muted small">{L('This class is selected: finished rounds are sent to it automatically.', '이 반이 선택되어 있어요. 연습을 마치면 기록이 자동으로 전송돼요.')}</p>
        </>
      )}
    </section>
  );
}

/** Teacher view: one row per student. Finger weak spots and CSV are marked as planned Pro features (display only). */
function TeacherDashboard({ rows, L, sample = false }: { rows: Row[]; L: Tr; sample?: boolean }) {
  const { lang } = useLang();
  const wk = weekKey(new Date());
  const idle = useMemo(() => new Set(inactive(rows, Date.now()).map((m) => m.uid)), [rows]);
  const sorted = useMemo(() => rows.slice().sort((a, b) => (b.stageNo ?? 0) - (a.stageNo ?? 0) || a.nickname.localeCompare(b.nickname)), [rows]);
  if (rows.length === 0) return <p className="muted">{L('No students yet. Share the class code.', '아직 학생이 없어요. 반 코드를 알려 주세요.')}</p>;
  const avg = classAverage(rows, { includeHidden: true });
  return (
    <>
      <p className="card small" role="status" data-testid="class-average">
        {L('Class average', '반 평균')} ({avg.n} {L('students', '명')}): {L('best speed', '최고 타수')} <b>{avg.bestCpm}</b> {L('keys/min', '타/분')} · {L('accuracy', '정확도')} <b>{avg.avgAccuracy}%</b>
        {idle.size > 0 && <> · {trf(lang, '{n} not practising for 7+ days', '7일 이상 쉰 학생 {n}명', { n: idle.size })}</>}
      </p>
      <div className="table-wrap">
        <table data-testid="dashboard">
          <caption className="sr-only">{L('Students', '학생')}</caption>
          <thead><tr>
            <th scope="col">{L('Nickname', '닉네임')}</th>
            <th scope="col">{L('Stage', '현재 단계')}</th>
            <th scope="col">{L('Last speed', '최근 타수')}</th>
            <th scope="col">{L('Last accuracy', '최근 정확도')}</th>
            <th scope="col">{L('Best speed', '최고 타수')}</th>
            <th scope="col">{L('Rounds', '횟수')}</th>
            <th scope="col">{L('Last practice', '마지막 연습')}</th>
            <th scope="col">{L('Weakest finger', '약한 손가락')} <ProBadge /></th>
          </tr></thead>
          <tbody>
            {sorted.map((m) => {
              const wf = weakestFinger(m);
              return (
                <tr key={m.uid} className={idle.has(m.uid) ? 'is-idle' : undefined}>
                  <td>{m.nickname}{m.hidden && ` · ${L('hidden', '숨김')}`}</td>
                  <td lang="ko">{stageLabel(m, lang)}</td>
                  <td>{m.lastCpm ?? '–'}</td>
                  <td>{m.lastAccuracy !== undefined ? `${m.lastAccuracy}%` : '–'}</td>
                  <td>{memberBestCpm(m)}</td>
                  <td>{m.rounds}</td>
                  <td>{ago(m.lastActiveMs, lang)}{idle.has(m.uid) && ' ⚠'}</td>
                  <td>{wf ? `${loc(FINGERS[wf[0] as FingerId].name, lang)} ${wf[1]}%` : '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="row">
        <button type="button" className="btn ghost sm" disabled={sample} onClick={() => {
          const blob = new Blob(['﻿' + rosterToCsv(rows, wk)], { type: 'text/csv;charset=utf-8' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'class-roster.csv';
          a.click();
          URL.revokeObjectURL(a.href);
        }}>{L('Download class CSV (nicknames and stats only)', '반 전체 CSV 받기(닉네임·기록만)')}</button>
        <ProBadge note />
      </p>
      <ul className="hub-grid" data-testid="pro-planned">
        <li><div className="hub-card"><h2>{L('Assign practice texts', '연습 글 지정')} <ProBadge /></h2><p>{L('Give the class this week’s words to type. Not built yet.', '이번 주 수업 낱말을 반 연습으로 내주기. 아직 준비 중이에요.')}</p></div></li>
        <li><div className="hub-card"><h2>{L('Weekly report', '주간 리포트')} <ProBadge /></h2><p>{L('A one-page summary of the class each week. Not built yet.', '반마다 매주 한 장 요약. 아직 준비 중이에요.')}</p></div></li>
      </ul>
    </>
  );
}

function Board({ rows, L, viewerIsTeacher, selfUid }: { rows: Row[]; L: Tr; viewerIsTeacher: boolean; selfUid?: string }) {
  const [mode, setMode] = useState<RankMode>('weekly');
  const wk = weekKey(new Date());
  const ranked = useMemo(() => rank(rows, mode, { wk, viewerIsTeacher, selfUid }), [rows, mode, wk, viewerIsTeacher, selfUid]);
  const modes: [RankMode, string][] = [['weekly', L('This week', '이번 주')], ['xp', L('Total XP', '누적 XP')], ['speed', L('Speed', '타수')], ['accuracy', L('Accuracy', '정확도')]];
  if (rows.length === 0) return <p className="muted">{L('No students yet.', '아직 학생이 없어요.')}</p>;
  return (
    <>
      <p className="muted small">{L('Leaderboard. Students can hide themselves; improvement matters more than rank.', '순위표예요. 학생은 자기를 숨길 수 있고, 순위보다 나아진 정도가 중요해요.')}</p>
      <div className="chips" role="group" aria-label={L('Rank by', '정렬 기준')}>
        {modes.map(([m, label]) => <button key={m} type="button" className="chip" aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>)}
      </div>
      <div className="table-wrap">
        <table>
          <caption className="sr-only">{L('Class leaderboard', '반 순위표')}</caption>
          <thead><tr>
            <th scope="col">#</th><th scope="col">{L('Nickname', '닉네임')}</th><th scope="col">{L('Week XP', '주간 XP')}</th>
            <th scope="col">{L('Best speed', '최고 타수')}</th><th scope="col">{L('Accuracy', '정확도')}</th>
          </tr></thead>
          <tbody>
            {ranked.map(({ m, rank: r }) => (
              <tr key={m.uid} aria-current={m.uid === selfUid ? 'true' : undefined}>
                <td>{r}</td>
                <td>{m.nickname}{m.uid === selfUid && ` (${L('me', '나')})`}</td>
                <td>{m.weekKey === wk ? m.weeklyXp : 0}</td><td>{memberBestCpm(m)}</td><td>{m.avgAccuracy}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
