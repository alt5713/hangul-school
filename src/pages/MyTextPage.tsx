import { useEffect, useRef, useState } from 'react';
import { FinaleFX } from '../components/KeystrokeFX';
import { Practice } from '../components/Practice';
import type { PracticeSet } from '../data/curriculum';
import { awardResult, type Award } from '../lib/award';
import { LEVEL_TITLES } from '../lib/level';
import { EXAMPLE_TEXT, diffChars, isMostlyKorean, recognitionMatch, splitKoSentences, weakWords, type Diff } from '../lib/mytext';
import { cpm } from '../lib/score';
import { hasLocalKoVoice, speak } from '../lib/speak';
import { MAX_SECONDS, SttError, decodeAudio, transcribeKorean, type Progress } from '../lib/stt';
import { loadRoman, loadSets, saveSets, type Result } from '../lib/storage';
import { useLang, tr, loc } from '../lib/i18n';

type View = 'home' | 'type' | 'listen' | 'dictation' | 'speak' | 'weak';
const RATES = [0.6, 0.85, 1.1] as const;

function DiffView({ d }: { d: Diff }) {
  return (
    <p lang="ko" style={{ fontSize: 20, lineHeight: 1.8, margin: '4px 0' }}>
      {d.chars.map((c, i) => (
        <span key={i} className={c.status === 'ok' ? 'ok-text' : c.status === 'wrong' ? 'err' : 'muted'} style={c.status === 'missing' ? { textDecoration: 'underline dotted' } : undefined}>{c.ch}</span>
      ))}
      {d.extra.length > 0 && <span className="muted small"> (+ {d.extra.join('')})</span>}
    </p>
  );
}

export function MyTextPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const [text, setText] = useState('');
  const [sentences, setSentences] = useState<string[] | null>(null);
  const [example, setExample] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [view, setView] = useState<View>('home');
  const [rate, setRate] = useState<number>(0.85);
  const [allowOnline, setAllowOnline] = useState(false);
  const [voiceNote, setVoiceNote] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [result, setResult] = useState<{ r: Result; a: Award } | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [weak, setWeak] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  // speaking step
  const [rec, setRec] = useState<number | null>(null);
  const [busy, setBusy] = useState<{ i: number; p: Progress | 'decode' } | null>(null);
  const [heard, setHeard] = useState<Record<number, { text: string; pct: number }>>({});
  const [speakErr, setSpeakErr] = useState<string | null>(null);
  const mr = useRef<MediaRecorder | null>(null);

  useEffect(() => () => mr.current?.stream.getTracks().forEach((t) => t.stop()), []);

  function prepare(src: string, isExample = false) {
    const ss = splitKoSentences(src);
    setExample(isExample);
    setSaved(false);
    if (!src.trim()) return setMsg(L('Paste some Korean text first.', '먼저 한국어 글을 붙여넣어 주세요.'));
    if (!isMostlyKorean(src) || ss.length === 0)
      return setMsg(L('This page works with Korean text only. For other languages use My Sentence (it translates, and sends the text to a translation service).', '이 화면은 한국어 글만 써요. 다른 언어는 내 문장을 쓰세요(번역하면서 글이 번역 서비스로 전송돼요).'));
    setMsg(null);
    setSentences(ss);
    setAnswers(ss.map(() => ''));
    setSubmitted(false);
    setDone({});
    setHeard({});
    setView('home');
  }

  async function say(t: string) {
    const r = await speak(t, { rate, localOnly: !allowOnline });
    setVoiceNote(r === 'none');
  }

  function finish(r: Result, key: string) {
    setResult({ r, a: awardResult(r) });
    setDone((d) => ({ ...d, [key]: true }));
  }

  function submitDictation() {
    if (!sentences) return;
    setSubmitted(true);
    setDone((d) => ({ ...d, dictation: true }));
    setWeak(Array.from(new Set(sentences.flatMap((s, i) => weakWords(s, answers[i] ?? '')))).slice(0, 12));
  }

  async function startRec(i: number) {
    setSpeakErr(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return setSpeakErr('unsupported');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rcd = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rcd.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rcd.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRec(null);
        void recognise(i, new Blob(chunks, { type: rcd.mimeType || 'audio/webm' }));
      };
      mr.current = rcd;
      rcd.start();
      setRec(i);
      window.setTimeout(() => rcd.state === 'recording' && rcd.stop(), MAX_SECONDS * 1000);
    } catch {
      setSpeakErr('denied');
    }
  }

  async function recognise(i: number, blob: Blob) {
    if (!sentences || blob.size === 0) return setSpeakErr('empty');
    try {
      setBusy({ i, p: 'decode' });
      const audio = await decodeAudio(blob);
      const segs = await transcribeKorean(audio, (p) => setBusy({ i, p }));
      const textHeard = segs.map((s) => s.text).join(' ').trim();
      if (!textHeard) throw new SttError('empty');
      setHeard((h) => ({ ...h, [i]: { text: textHeard, pct: recognitionMatch(sentences[i], textHeard) } }));
      setDone((d) => ({ ...d, speak: true }));
    } catch (e) {
      setSpeakErr(e instanceof SttError ? e.kind : 'model');
    } finally {
      setBusy(null);
    }
  }

  const speakErrText: Record<string, string> = {
    unsupported: L('This browser cannot record. Try a recent Chrome, Edge or Safari.', '이 브라우저는 녹음을 지원하지 않아요. 최신 Chrome·Edge·Safari를 써 보세요.'),
    denied: L('Microphone access was blocked. Allow it in your browser settings.', '마이크 사용이 막혀 있어요. 브라우저 설정에서 허용해 주세요.'),
    empty: L('No speech was found. Try again closer to the microphone.', '말소리를 찾지 못했어요. 마이크에 가까이서 다시 해 보세요.'),
    tooLong: L(`Too long (max ${MAX_SECONDS} s).`, `너무 길어요(최대 ${MAX_SECONDS}초).`),
    decode: L('The recording could not be read. Try again.', '녹음을 읽지 못했어요. 다시 해 보세요.'),
    model: L('The speech model could not be loaded (the first use needs an internet connection to download it once).', '음성 인식 모델을 불러오지 못했어요(처음 한 번은 인터넷으로 내려받아야 해요).'),
  };

  const Back = () => (
    <p className="sr-crumb"><a href="#/mytext" onClick={(e) => { e.preventDefault(); setView('home'); setResult(null); }}>← {L('My Text', '내 글')}</a></p>
  );

  const SpeedControl = () => (
    <fieldset className="row" style={{ border: 0, padding: 0, margin: '8px 0' }}>
      <legend className="small muted">{L('Speed', '속도')}</legend>
      {RATES.map((r) => (
        <label key={r} className="check" style={{ marginRight: 12 }}>
          <input type="radio" name="rate" checked={rate === r} onChange={() => setRate(r)} /> {r === 0.6 ? L('Slow', '느리게') : r === 0.85 ? L('Normal', '보통') : L('Fast', '빠르게')}
        </label>
      ))}
    </fieldset>
  );

  const VoiceInfo = () => (
    <>
      <label className="check small">
        <input type="checkbox" checked={allowOnline} onChange={(e) => setAllowOnline(e.target.checked)} />{' '}
        {L('Also allow online voices (your browser may send the text to its voice service)', '온라인 음성도 허용(브라우저가 글을 음성 서비스로 보낼 수 있어요)')}
      </label>
      {(voiceNote || (!allowOnline && 'speechSynthesis' in window && window.speechSynthesis.getVoices().length > 0 && !hasLocalKoVoice())) && (
        <p className="err small" role="status">
          {L('No Korean voice on this device, so nothing is played. Install a Korean voice in your system settings, or tick the box above.', '이 기기에 한국어 음성이 없어서 소리가 나지 않아요. 시스템 설정에서 한국어 음성을 설치하거나 위 칸을 체크해 주세요.')}
        </p>
      )}
    </>
  );

  /* ---------------- home ---------------- */
  if (view === 'home' || !sentences)
    return (
      <>
        <p className="kicker">STARROAD · MY TEXT</p>
        <h1>{L('My Text', '내 글')}</h1>
        <p className="lead">{L('Paste Korean text, then type it, listen, write it from dictation, and say it aloud.', '한국어 글을 붙여넣고, 따라 치고, 듣고, 받아쓰고, 소리 내어 말해 보세요.')}</p>
        <section className="card small" aria-label={L('Privacy', '개인정보')}>
          <p>🔒 {L('Your text stays on this device. Nothing here is translated or uploaded; speech recognition runs on your device too.', '글은 이 기기 안에만 있어요. 여기서는 번역도 업로드도 하지 않고, 음성 인식도 기기 안에서 해요.')}</p>
          <p>📚 {L('Use your own writing or text you may use. Do not paste copyrighted song lyrics or exam passages.', '직접 쓴 글이나 쓸 수 있는 글만 넣으세요. 저작권이 있는 노래 가사나 시험 지문은 넣지 마세요.')}</p>
        </section>
        <form className="card form wide" onSubmit={(e) => { e.preventDefault(); prepare(text); }}>
          <label>
            {L('Korean text', '한국어 글')} <span className="muted small">— {L(`up to 12 sentences, ${120} characters each`, '문장 12개까지, 문장당 120자까지')}</span>
            <textarea data-typing-sound rows={6} lang="ko" spellCheck={false} autoComplete="off" value={text} maxLength={1500} onChange={(e) => setText(e.target.value)} />
          </label>
          <p className="row">
            <button className="btn primary" type="submit" disabled={!text.trim()}>{L('Get ready', '시작 준비')}</button>
            <button type="button" className="btn ghost" onClick={() => { setText(EXAMPLE_TEXT); prepare(EXAMPLE_TEXT, true); }}>{L('Try example text', '예시 글로 해 보기')}</button>
          </p>
          {msg && <p className="err" role="alert">{msg}</p>}
        </form>
        {sentences && (
          <section className="card">
            <h2>{L('Your sentences', '내 문장')}{example && <span className="muted small"> · {L('Example data', '예시 데이터')}</span>}</h2>
            <ol lang="ko">{sentences.map((s, i) => <li key={i}>{s}</li>)}</ol>
            <p className="row">
              {([['type', L('1. Type', '1. 따라 치기')], ['listen', L('2. Listen', '2. 듣기')], ['dictation', L('3. Dictation', '3. 받아쓰기')], ['speak', L('4. Say it', '4. 따라 말하기')]] as const).map(([k, label]) => (
                <button key={k} className="btn primary" onClick={() => { setView(k); setResult(null); }}>{done[k] ? '✓ ' : ''}{label}</button>
              ))}
            </p>
            <p className="row">
              <button className="btn ghost sm" disabled={saved} onClick={() => { saveSets([...loadSets(), { id: String(Date.now()), date: new Date().toISOString(), items: sentences.map((s) => ({ source: '', ko: s })) }]); setSaved(true); }}>
                {saved ? L('Saved on this device', '이 기기에 저장됨') : L('Save on this device', '이 기기에 저장')}
              </button>
            </p>
          </section>
        )}
      </>
    );

  /* ---------------- type / weak ---------------- */
  if (view === 'type' || view === 'weak') {
    const items = view === 'weak' ? weak : sentences;
    const lesson: PracticeSet = { id: `mytext/${view}`, title: { en: 'My Text', ko: '내 글' }, items: items.map((t) => ({ text: t })) };
    return (
      <>
        <Back />
        <h1>{view === 'weak' ? L('Practise the missed words', '틀린 단어 다시 연습') : L('Type it', '따라 치기')}</h1>
        {result ? (
          <section className="card result" aria-live="polite">
            <FinaleFX />
            <h2>{L('Done!', '완료!')}</h2>
            <p className="stars">{'★'.repeat(result.r.stars)}{'☆'.repeat(3 - result.r.stars)}</p>
            <p>{L('Speed', '속도')}: <b>{result.r.speed}</b> WPM · <b>{cpm(result.r.jamo ?? 0, result.r.seconds)}</b> {L('keystrokes/min', '타/분')} · {L('Accuracy', '정확도')}: <b>{result.r.accuracy}%</b> · {L('Time', '시간')}: <b>{result.r.seconds}s</b></p>
            <p className={result.a.leveledUp ? 'ok-text levelup' : 'muted'} role="status">+{result.a.gained} XP · Lv {result.a.after.level} {loc(LEVEL_TITLES[result.a.after.level - 1], lang)}</p>
            <p className="row">
              <button className="btn primary" onClick={() => { setView('listen'); setResult(null); }}>{L('Next: Listen', '다음: 듣기')} →</button>
              <button className="btn ghost" onClick={() => setResult(null)}>{L('Again', '다시')}</button>
            </p>
          </section>
        ) : (
          <>
            <SpeedControl />
            <VoiceInfo />
            <Practice key={view} lesson={lesson} showRoman={loadRoman()} onDone={(r) => finish(r, view === 'weak' ? 'weak' : 'type')} extra={(item) => (
              <p className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
                <button type="button" className="btn ghost sm" onClick={() => void say(item.text)}>🔊 {L('Listen', '듣기')}</button>
              </p>
            )} />
          </>
        )}
      </>
    );
  }

  /* ---------------- listen ---------------- */
  if (view === 'listen')
    return (
      <>
        <Back />
        <h1>{L('Listen', '듣기')}</h1>
        <SpeedControl />
        <VoiceInfo />
        <ol className="pairs">
          {sentences.map((s, i) => (
            <li key={i}>
              <span lang="ko" style={{ fontSize: 20, fontWeight: 700 }}>{s}</span>
              <span className="row"><button className="btn ghost sm" onClick={() => { void say(s); setDone((d) => ({ ...d, listen: true })); }} aria-label={`${L('Play', '듣기')}: ${s}`}>🔊 {L('Play', '듣기')}</button></span>
            </li>
          ))}
        </ol>
        <p className="row"><button className="btn primary" onClick={() => setView('dictation')}>{L('Next: Dictation', '다음: 받아쓰기')} →</button></p>
      </>
    );

  /* ---------------- dictation ---------------- */
  if (view === 'dictation')
    return (
      <>
        <Back />
        <h1>{L('Dictation', '받아쓰기')}</h1>
        <p className="lead">{L('Listen and type what you hear. The text stays hidden until you submit.', '듣고 들리는 대로 쓰세요. 제출하기 전에는 원문이 보이지 않아요.')}</p>
        {!submitted && (<><SpeedControl /><VoiceInfo /></>)}
        <ol className="pairs">
          {sentences.map((s, i) => (
            <li key={i}>
              {!submitted ? (
                <>
                  <span className="row"><button className="btn ghost sm" onClick={() => void say(s)} aria-label={`${L('Play sentence', '문장 듣기')} ${i + 1}`}>🔊 {i + 1}</button></span>
                  <input data-typing-sound lang="ko" spellCheck={false} autoComplete="off" autoCapitalize="off" value={answers[i] ?? ''} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} aria-label={`${L('Answer', '답')} ${i + 1}`} />
                </>
              ) : (
                <>
                  <DiffView d={diffChars(s, answers[i] ?? '')} />
                  <span className="muted small">{diffChars(s, answers[i] ?? '').ratio}% {L('of characters match', '글자가 맞아요')}</span>
                </>
              )}
            </li>
          ))}
        </ol>
        {!submitted ? (
          <p className="row"><button className="btn primary" onClick={submitDictation}>{L('Submit and show the text', '제출하고 원문 보기')}</button></p>
        ) : (
          <section className="card" aria-live="polite">
            <p>{L('Green = correct, red = wrong, dotted gray = missing.', '초록 = 맞음, 빨강 = 틀림, 점선 회색 = 빠짐.')}</p>
            {weak.length > 0 ? (
              <>
                <p lang="ko"><b>{L('Words to practise', '다시 연습할 단어')}:</b> {weak.join(' · ')}</p>
                <p className="row"><button className="btn primary" onClick={() => { setView('weak'); setResult(null); }}>{L('Practise these words', '이 단어 연습')}</button></p>
              </>
            ) : <p className="ok-text">✓ {L('No mistakes!', '틀린 곳이 없어요!')}</p>}
            <p className="row">
              <button className="btn ghost" onClick={() => { setSubmitted(false); setAnswers(sentences.map(() => '')); }}>{L('Try again', '다시 하기')}</button>
              <button className="btn primary" onClick={() => setView('speak')}>{L('Next: Say it', '다음: 따라 말하기')} →</button>
            </p>
          </section>
        )}
      </>
    );

  /* ---------------- speak ---------------- */
  return (
    <>
      <Back />
      <h1>{L('Say it', '따라 말하기')}</h1>
      <p className="lead">{L('Listen, then record yourself saying each sentence. We show how much of it the speech recogniser heard.', '듣고 따라 말해 녹음하면, 음성 인식기가 얼마나 알아들었는지 보여 줘요.')}</p>
      <p className="card small">{L('This is a recognition match, not a pronunciation score. Noise, the microphone or the model can also cause mismatches. Recording stays on this device.', '인식 일치율이에요. 발음 점수가 아니에요. 소음, 마이크, 모델 때문에도 달라질 수 있어요. 녹음은 이 기기 밖으로 나가지 않아요.')}</p>
      <SpeedControl />
      <VoiceInfo />
      <ol className="pairs">
        {sentences.map((s, i) => (
          <li key={i}>
            <span lang="ko" style={{ fontSize: 20, fontWeight: 700 }}>{s}</span>
            <span className="row">
              <button className="btn ghost sm" onClick={() => void say(s)} aria-label={`${L('Play', '듣기')}: ${s}`}>🔊</button>
              {rec === i ? (
                <button className="btn primary sm" onClick={() => mr.current?.state === 'recording' && mr.current.stop()}>⏹ {L('Stop', '멈추기')}</button>
              ) : (
                <button className="btn ghost sm" disabled={rec !== null || busy !== null} onClick={() => void startRec(i)}>🎙️ {L('Record', '녹음')}</button>
              )}
            </span>
            {busy?.i === i && (
              <span role="status" className="muted small">
                {busy.p === 'decode' ? L('Reading audio…', '음성을 읽는 중…') : busy.p.phase === 'download' ? L(`Downloading the speech model (first time only)… ${busy.p.percent ?? 0}%`, `음성 인식 모델 내려받는 중(처음 한 번만)… ${busy.p.percent ?? 0}%`) : L('Listening…', '듣는 중…')}
              </span>
            )}
            {heard[i] && (
              <span className="small" lang="ko">
                {L('Heard', '인식')}: “{heard[i].text}” · <b>{heard[i].pct}%</b> {L('recognition match', '인식 일치율')}
                <DiffView d={diffChars(s, heard[i].text)} />
              </span>
            )}
          </li>
        ))}
      </ol>
      {speakErr && <p className="err" role="alert">{speakErrText[speakErr] ?? speakErrText.model}</p>}
    </>
  );
}
