import { useEffect, useMemo, useState } from 'react';
import { backendConfigured } from '../lib/backend';
import * as api from '../lib/classApi';
import { useLang, tr, loc } from '../lib/i18n';
import { LEVEL_TITLES } from '../lib/level';
import { classAverage, inactive, rank, rosterToCsv, weekKey, type Member, type RankMode } from '../lib/ranking';

type Row = Member & { lastActiveMs?: number };

/** Sample rows shown only when no backend is configured. Labelled 예시 데이터 / sample data. */
const DEMO: Row[] = [
  ['Mina', 420, 3, 31.5, 97, 12, 190], ['Joon', 260, 3, 28, 92, 9, 120], ['Alex', 90, 1, 15, 84, 4, 90],
  ['Sora', 610, 4, 36, 95, 18, 0], ['Ben', 40, 1, 9.5, 71, 2, 40],
].map(([n, xp, level, bestSpeed, avgAccuracy, rounds, weeklyXp], i) => ({
  uid: `demo${i}`, nickname: n as string, xp: xp as number, level: level as number, bestSpeed: bestSpeed as number,
  avgAccuracy: avgAccuracy as number, rounds: rounds as number, weeklyXp: weeklyXp as number, weekKey: weekKey(new Date()), hidden: false,
}));

export function ClassroomPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const configured = backendConfigured();

  return (
    <>
      <p className="kicker">{L('CLASSROOM', '우리 반')}</p>
      <h1>{L('Type together, grow together.', '같이 치고, 같이 성장해요.')}</h1>
      <p className="lead">
        {L(
          'Teachers create a class and share a code. Students join with a nickname, practise typing, and see speed, accuracy and levels in their class.',
          '교사가 반을 만들고 코드를 알려 주면, 학생이 닉네임으로 가입해 타자 연습을 하고 반 안에서 속도·정확도·레벨을 함께 봐요.'
        )}
      </p>
      {configured ? <Live /> : <NotConfigured L={L} />}
    </>
  );
}

function NotConfigured({ L }: { L: (en: string, ko: string) => string }) {
  return (
    <>
      <section className="card" role="note">
        <h2>{L('Class server is not connected yet', '반 서버가 아직 연결되지 않았어요')}</h2>
        <p className="muted">
          {L(
            'Set the VITE_FIREBASE_* values (see .env.example and README) to turn this on. Until then your progress stays on this device.',
            'VITE_FIREBASE_* 값을 설정하면 켜져요(.env.example, README 참고). 그 전에는 진도가 이 기기에만 저장돼요.'
          )}
        </p>
      </section>
      <h2>{L('Preview (sample data)', '미리보기 (예시 데이터)')}</h2>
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

  const run = async (fn: () => Promise<unknown>) => {
    setErr('');
    try { await fn(); } catch (e) { setErr(msg(e)); }
  };
  const pick = (id: string) => { setActive(id); api.setActiveClass(id); };

  if (user === undefined) return <p className="muted" role="status">{L('Loading…', '불러오는 중…')}</p>;
  if (!user) return <SignIn L={L} run={run} err={err} />;

  const cls = classes.find((c) => c.id === active) ?? null;
  return (
    <>
      <p className="row small muted">
        {user.anonymous ? L('Guest', '게스트') : user.email}
        <button className="btn ghost sm" onClick={() => run(async () => { pick(''); await api.signOutUser(); })}>{L('Sign out', '로그아웃')}</button>
      </p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="hub-grid">
        <Create L={L} user={user} run={run} onDone={(id) => refresh(user.uid).then(() => pick(id))} />
        <Join L={L} run={run} onDone={(id) => refresh(user.uid).then(() => pick(id))} />
      </div>
      {classes.length > 0 && (
        <>
          <h2>{L('My classes', '내 반')}</h2>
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

const msg = (e: any) => (e?.message ?? String(e)).replace(/^Firebase:\s*/, '').replace(/^functions\/[a-z-]+:\s*/i, '');

function SignIn({ L, run, err }: { L: (en: string, ko: string) => string; run: (f: () => Promise<unknown>) => Promise<void>; err: string }) {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  return (
    <section className="card" aria-labelledby="si-h">
      <h2 id="si-h">{L('Sign in', '로그인')}</h2>
      <p className="row">
        <button className="btn primary" type="button" onClick={() => run(api.signInWithGoogle)}>{L('Continue with Google', 'Google 계정으로 계속')}</button>
      </p>
      <p className="muted small">{L('or with email', '또는 이메일로')}</p>
      <form className="form" onSubmit={(e) => { e.preventDefault(); run(() => api.signIn(email, pw)); }}>
        <label>{L('Email (teachers, or students who want to keep progress)', '이메일 (교사, 또는 기록을 이어 가고 싶은 학생)')}
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>{L('Password (6+ characters)', '비밀번호 (6자 이상)')}
          <input type="password" autoComplete="current-password" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} required />
        </label>
        <p className="row">
          <button className="btn primary" type="submit">{L('Sign in', '로그인')}</button>
          <button className="btn ghost" type="button" onClick={() => run(() => api.signUp(email, pw))}>{L('Create account', '계정 만들기')}</button>
        </p>
      </form>
      <p className="muted small">{L('Students can also join as a guest with just a nickname. A guest cannot create classes and may lose progress if browser data is cleared.', '학생은 닉네임만으로 게스트 참여도 할 수 있어요. 게스트는 반을 만들 수 없고, 브라우저 데이터를 지우면 기록을 잃을 수 있어요.')}</p>
      <button className="btn ghost" onClick={() => run(api.signInGuest)}>{L('Continue as guest', '게스트로 계속')}</button>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}

function Create({ L, user, run, onDone }: { L: (en: string, ko: string) => string; user: api.User; run: (f: () => Promise<unknown>) => Promise<void>; onDone: (id: string) => void }) {
  const [name, setName] = useState('');
  if (user.anonymous) return <div className="hub-card"><h2>{L('Create a class', '반 만들기')}</h2><p className="muted">{L('Teachers: sign in with a Google or email account to create a class.', '교사는 Google 또는 이메일 계정으로 로그인하면 반을 만들 수 있어요.')}</p></div>;
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api.createClass(name); setName(''); onDone(r.classId); }); }}>
      <h2>{L('Create a class (teacher)', '반 만들기 (교사)')}</h2>
      <label>{L('Class name', '반 이름')}<input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required /></label>
      <button className="btn primary" type="submit">{L('Create', '만들기')}</button>
    </form>
  );
}

function Join({ L, run, onDone }: { L: (en: string, ko: string) => string; run: (f: () => Promise<unknown>) => Promise<void>; onDone: (id: string) => void }) {
  const [code, setCode] = useState('');
  const [nick, setNick] = useState('');
  return (
    <form className="card form" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api.joinClass(code, nick); setCode(''); onDone(r.classId); }); }}>
      <h2>{L('Join a class (student)', '반 가입 (학생)')}</h2>
      <label>{L('Class code', '반 코드')}<input value={code} maxLength={8} autoCapitalize="characters" onChange={(e) => setCode(e.target.value)} required /></label>
      <label>{L('Nickname (shown to classmates, no real name needed)', '닉네임 (반 친구에게 보여요, 실명 필요 없음)')}<input value={nick} maxLength={20} onChange={(e) => setNick(e.target.value)} required /></label>
      <button className="btn primary" type="submit">{L('Join', '가입')}</button>
    </form>
  );
}

function ClassView({ cls, user, run, onLeft, L }: { cls: api.ClassInfo; user: api.User; run: (f: () => Promise<unknown>) => Promise<void>; onLeft: () => void; L: (en: string, ko: string) => string }) {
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
      {isTeacher && <p className="card">{L('Class code', '반 코드')}: <b className="lvl-num" style={{ fontSize: 24, letterSpacing: 4 }}>{cls.code}</b> <span className="muted small">· {cls.memberCount} {L('students', '명')}</span></p>}
      <Board rows={rows} L={L} viewerIsTeacher={isTeacher} selfUid={user.uid} />
      {!isTeacher && me && (
        <p className="row">
          <label className="check">
            <input type="checkbox" checked={!me.hidden} onChange={(e) => run(() => api.setRankVisible(cls.id, e.target.checked))} />
            {L('Show me on the class leaderboard', '반 순위표에 나를 보여 주기')}
          </label>
          <button className="btn ghost sm" onClick={() => confirm(L('Leave this class? Your record in it is deleted.', '이 반에서 나갈까요? 이 반의 기록이 삭제돼요.')) && run(async () => { await api.leaveClass(cls.id); onLeft(); })}>{L('Leave class', '반 나가기')}</button>
        </p>
      )}
      <p className="muted small">{L('Your class is selected: finished typing rounds are sent to it automatically.', '이 반이 선택되어 있어요. 타자 연습을 마치면 기록이 자동으로 전송돼요.')}</p>
    </section>
  );
}

function Board({ rows, L, viewerIsTeacher, selfUid }: { rows: Row[]; L: (en: string, ko: string) => string; viewerIsTeacher: boolean; selfUid?: string }) {
  const { lang } = useLang();
  const [mode, setMode] = useState<RankMode>('weekly');
  const wk = weekKey(new Date());
  const ranked = useMemo(() => rank(rows, mode, { wk, viewerIsTeacher, selfUid }), [rows, mode, wk, viewerIsTeacher, selfUid]);
  const idle = useMemo(() => (viewerIsTeacher ? inactive(rows, Date.now()).map((m) => m.uid) : []), [rows, viewerIsTeacher]);
  const modes: [RankMode, string][] = [['weekly', L('This week', '이번 주')], ['xp', L('Total XP', '누적 XP')], ['speed', L('Speed', '속도')], ['accuracy', L('Accuracy', '정확도')]];
  if (rows.length === 0) return <p className="muted">{L('No students yet.', '아직 학생이 없어요.')}</p>;
  const avg = classAverage(rows, { includeHidden: viewerIsTeacher });
  const me = rows.find((m) => m.uid === selfUid);
  return (
    <>
      <p className="card small" role="status">
        {L('Class average', '반 평균')} ({avg.n} {L('students', '명')}{viewerIsTeacher ? '' : `, ${L('hidden students excluded', '숨긴 학생 제외')}`}): {L('speed', '속도')} <b>{avg.bestSpeed}</b> WPM ({Math.round(avg.bestSpeed * 50) / 10} {L('keystrokes/min', '타/분')}) · {L('accuracy', '정확도')} <b>{avg.avgAccuracy}%</b>
        {me && <> · {L('you', '나')}: <b>{me.bestSpeed}</b> WPM · <b>{me.avgAccuracy}%</b></>}
      </p>
      {viewerIsTeacher && (
        <p className="row">
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              const blob = new Blob(['\ufeff' + rosterToCsv(rows, wk)], { type: 'text/csv;charset=utf-8' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'class-roster.csv';
              a.click();
              URL.revokeObjectURL(a.href);
            }}
          >
            {L('Download class CSV (nicknames and stats only)', '반 전체 CSV 받기(닉네임·기록만)')}
          </button>
        </p>
      )}
      <div className="chips" role="group" aria-label={L('Rank by', '정렬 기준')}>
        {modes.map(([m, label]) => <button key={m} type="button" className="chip" aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>)}
      </div>
      <div className="table-wrap">
        <table>
          <caption className="sr-only">{L('Class leaderboard', '반 순위표')}</caption>
          <thead><tr>
            <th scope="col">#</th><th scope="col">{L('Nickname', '닉네임')}</th><th scope="col">{L('Level', '레벨')}</th>
            <th scope="col">{L('Week XP', '주간 XP')}</th><th scope="col">{L('Best speed', '최고 속도')}</th><th scope="col">{L('Accuracy', '정확도')}</th><th scope="col">{L('Rounds', '횟수')}</th>
            {viewerIsTeacher && <th scope="col">{L('Status', '상태')}</th>}
          </tr></thead>
          <tbody>
            {ranked.map(({ m, rank: r }) => (
              <tr key={m.uid} aria-current={m.uid === selfUid ? 'true' : undefined}>
                <td>{r}</td>
                <td>{m.nickname}{m.uid === selfUid && ` (${L('me', '나')})`}{m.hidden && ` · ${L('hidden', '숨김')}`}</td>
                <td>Lv {m.level} {(LEVEL_TITLES[Math.min(m.level, 10) - 1] ? loc(LEVEL_TITLES[Math.min(m.level, 10) - 1], lang) : '')}</td>
                <td>{m.weekKey === wk ? m.weeklyXp : 0}</td><td>{m.bestSpeed}</td><td>{m.avgAccuracy}%</td><td>{m.rounds}</td>
                {viewerIsTeacher && <td>{idle.includes(m.uid) ? L('inactive 7d+', '7일 이상 쉼') : '✓'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
