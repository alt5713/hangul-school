import { useEffect, useRef, useState } from 'react';
import { backendConfigured } from '../lib/backend';
import { onUser, type User } from '../lib/classApi';
import * as pay from '../lib/billingApi';
import { PLAN_LIST } from '../data/plans';
import { useLang, tr, loc, trf } from '../lib/i18n';

const msg = (e: any) => (e?.message ?? String(e)).replace(/^Firebase:\s*/, '').replace(/^functions\/[a-z-]+:\s*/i, '');
const won = (n: number) => n.toLocaleString('ko-KR');

/** #/pro: buy a Pro pass for teachers (REQ-022). Test mode only: no real money moves. */
export function ProPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [user, setUser] = useState<User | null | undefined>(backendConfigured() ? undefined : null);
  const [proUntil, setProUntil] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    if (!backendConfigured()) return;
    let stop: (() => void) | undefined;
    onUser(setUser).then((s) => { stop = s; });
    return () => stop?.();
  }, []);

  useEffect(() => {
    if (!user || user.anonymous) return;
    pay.loadProUntil(user.uid).then(setProUntil).catch(() => setProUntil(null));
  }, [user]);

  // Back from Toss or PayPal: finish the payment on the server once.
  useEffect(() => {
    if (!user || handled.current) return;
    const back = pay.readReturn(window.location.search);
    if (!back) return;
    handled.current = true;
    pay.clearReturn();
    if (back.kind === 'cancel') { setNote({ ok: false, text: L('Payment cancelled. Nothing was charged.', '결제를 취소했어요. 청구된 금액은 없어요.') }); return; }
    if (back.kind === 'fail') { setNote({ ok: false, text: L('The payment did not go through.', '결제가 완료되지 않았어요.') + (back.message ? ` (${back.message})` : '') }); return; }
    setBusy(true);
    const done = back.kind === 'toss' ? pay.confirmToss(back.paymentKey, back.orderId, back.amount) : pay.capturePaypal(back.orderId);
    done.then((r) => {
      setProUntil(r.proUntil);
      setNote({ ok: true, text: L('Payment confirmed (test mode). Pro is on.', '결제가 확인됐어요 (테스트 모드). Pro가 켜졌어요.') });
    }).catch((e) => setNote({ ok: false, text: msg(e) })).finally(() => setBusy(false));
  }, [user]);

  const buy = async (planId: string, provider: pay.Provider) => {
    if (!user) return;
    setBusy(true);
    setNote(null);
    try {
      const o = await pay.createOrder(planId, provider);
      if (provider === 'toss') await pay.payWithToss(o, user.uid);
      else if (o.approveUrl) window.location.assign(o.approveUrl);
    } catch (e) {
      setNote({ ok: false, text: msg(e) });
    } finally {
      setBusy(false);
    }
  };

  const active = !!proUntil && proUntil > Date.now();
  const canPay = !!user && !user.anonymous && !busy;

  return (
    <>
      <p className="kicker">{L('PRO FOR TEACHERS', '강사용 Pro')}</p>
      <h1>{L('Hangul School Pro', '한글스쿨 Pro')}</h1>
      <p className="pro-test" role="note" data-testid="test-mode">
        {L('TEST MODE: payments use test keys. No real money is charged.', '테스트 모드: 테스트 키로만 결제해요. 실제 돈은 나가지 않아요.')}
      </p>
      <p className="lead">{L('One-time passes, no automatic renewal. Students always practise for free.', '한 번 결제하는 이용권이에요. 자동으로 갱신되지 않아요. 학생 연습은 언제나 무료예요.')}</p>

      {active && <p className="hub-card" data-testid="pro-active">
        {trf(lang, 'Pro is on until {date}.', 'Pro 이용 중: {date}까지.', { date: new Date(proUntil!).toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US') })}
      </p>}
      {note && <p className={note.ok ? 'ok-text' : 'err'} role="status">{note.text}</p>}

      {!backendConfigured() && <p className="muted">{L('Payments are not set up on this site yet.', '이 사이트에는 아직 결제가 연결되지 않았어요.')}</p>}
      {backendConfigured() && user === null && <p><a className="btn primary" href="#/class">{L('Sign in on the Class page first', '먼저 반 화면에서 로그인해 주세요')}</a></p>}
      {user?.anonymous && <p className="muted">{L('Guest accounts cannot buy Pro. Sign in with email or Google on the Class page.', '게스트 계정으로는 살 수 없어요. 반 화면에서 이메일이나 Google로 로그인해 주세요.')}</p>}

      <ul className="hub-grid" data-testid="plans">
        {PLAN_LIST.map((p) => (
          <li key={p.id}>
            <div className="hub-card">
              <h2>{loc(p.name, lang)}</h2>
              <p><strong>{won(p.krw)}원</strong> <span className="muted">· US${p.usd}</span></p>
              <p className="row">
                <button className="btn primary" disabled={!canPay || !pay.tossReady()} onClick={() => buy(p.id, 'toss')}>
                  {L('Card (Toss, Korea)', '카드 결제 (토스)')}
                </button>
                <button className="btn ghost" disabled={!canPay || !pay.paypalReady()} onClick={() => buy(p.id, 'paypal')}>PayPal</button>
              </p>
            </div>
          </li>
        ))}
      </ul>
      {(!pay.tossReady() || !pay.paypalReady()) && backendConfigured() && (
        <p className="muted small">{L('A payment method stays off until its test key is set.', '테스트 키가 들어가기 전까지 해당 결제 버튼은 꺼져 있어요.')}</p>
      )}
      <p className="muted small">{L('Pro adds several classes per teacher, mistakes by finger for each student and class records as CSV. Refunds: see the refund policy before paying.', 'Pro에는 강사 한 명의 여러 반, 학생별 손가락 약점, 반 기록 CSV가 들어가요. 환불은 결제 전에 환불정책을 확인해 주세요.')}</p>
    </>
  );
}
