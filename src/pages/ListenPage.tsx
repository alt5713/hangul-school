import { useEffect, useRef, useState } from 'react';
import { Practice } from '../components/Practice';
import { FinaleFX } from '../components/KeystrokeFX';
import type { PracticeSet } from '../data/curriculum';
import { awardResult, type Award } from '../lib/award';
import { LEVEL_TITLES } from '../lib/level';
import { cpm } from '../lib/score';
import { speak } from '../lib/speak';
import { EXAMPLE_SEGMENTS, MAX_BYTES, MAX_SECONDS, SttError, decodeAudio, toLines, transcribeKorean, type Progress, type Segment } from '../lib/stt';
import { loadRoman, loadSets, saveSets, type Result } from '../lib/storage';
import { TARGET_LANGS, TranslateError, translateFromKorean } from '../lib/translate';
import { useLang, tr, loc } from '../lib/i18n';

type Line = Segment & { tr?: string };
const K_LANG = 'hs.listenlang.v1';

function loadTarget() {
  try {
    return localStorage.getItem(K_LANG) || 'en';
  } catch {
    return 'en';
  }
}

export function ListenPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);

  const [target, setTarget] = useState(loadTarget);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState<Progress | 'decode' | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [trNote, setTrNote] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[] | null>(null);
  const [example, setExample] = useState(false);
  const [mode, setMode] = useState<{ kind: 'type' | 'dictation'; items: Line[] } | null>(null);
  const [result, setResult] = useState<{ r: Result; a: Award } | null>(null);
  const [saved, setSaved] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const audioRef = useRef<HTMLAudioElement>(null);
  const stopAt = useRef<number | null>(null);

  useEffect(() => () => {
    window.clearInterval(timer.current);
    rec.current?.stream.getTracks().forEach((t) => t.stop());
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const setAudio = (b: Blob | null) => {
    setBlob(b);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return b ? URL.createObjectURL(b) : null;
    });
    setLines(null);
    setExample(false);
    setErr(null);
    setTrNote(null);
  };

  async function startRec() {
    setErr(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErr('unsupported');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        window.clearInterval(timer.current);
        setRecording(false);
        const b = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        if (b.size > 0) setAudio(b);
        else setErr('empty');
      };
      rec.current = mr;
      mr.start();
      setSecs(0);
      setRecording(true);
      timer.current = window.setInterval(() => {
        setSecs((s) => {
          if (s + 1 >= MAX_SECONDS) mr.state === 'recording' && mr.stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setErr('denied');
    }
  }

  function onFile(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_BYTES) return setErr('tooBig');
    setAudio(f);
  }

  async function translateAll(ls: Line[], to: string) {
    setTrNote(null);
    const next = [...ls];
    for (let i = 0; i < next.length; i++) {
      try {
        next[i] = { ...next[i], tr: await translateFromKorean(next[i].text, to) };
        setLines([...next]);
      } catch (e) {
        setTrNote(e instanceof TranslateError && e.kind === 'quota' ? 'quota' : 'network');
        break;
      }
    }
  }

  async function transcribe() {
    if (!blob) return;
    setErr(null);
    setLines(null);
    try {
      setBusy('decode');
      const audio = await decodeAudio(blob);
      const segs = await transcribeKorean(audio, setBusy);
      const ls = toLines(segs);
      if (!ls.length) throw new SttError('empty');
      setLines(ls);
      setBusy(null);
      void translateAll(ls, target);
    } catch (e) {
      setBusy(null);
      setErr(e instanceof SttError ? e.kind : 'model');
    }
  }

  function useExample() {
    setAudio(null);
    setExample(true);
    const ls = toLines(EXAMPLE_SEGMENTS);
    setLines(ls);
    void translateAll(ls, target);
  }

  function play(l: Line) {
    const a = audioRef.current;
    if (a && url) {
      a.currentTime = l.start;
      stopAt.current = l.end;
      void a.play().catch(() => speak(l.text));
    } else speak(l.text);
  }

  function begin(kind: 'type' | 'dictation', items: Line[]) {
    setMode({ kind, items });
    setResult(null);
  }

  function saveSet() {
    if (!lines) return;
    saveSets([...loadSets(), { id: String(Date.now()), date: new Date().toISOString(), items: lines.map((l) => ({ source: l.tr ?? '', ko: l.text })) }]);
    setSaved(true);
  }

  const errText: Record<string, string> = {
    unsupported: L('This browser cannot record or run the speech model. Try a recent Chrome, Edge or Safari, or upload an audio file.', '이 브라우저는 녹음이나 음성 인식을 지원하지 않아요. 최신 Chrome·Edge·Safari를 쓰거나 음성 파일을 올려 주세요.'),
    denied: L('Microphone access was blocked. Allow the microphone in your browser settings, or upload an audio file instead.', '마이크 사용이 막혀 있어요. 브라우저 설정에서 마이크를 허용하거나 음성 파일을 올려 주세요.'),
    empty: L('No Korean speech was found. Record closer to the microphone and try again.', '한국어 음성을 찾지 못했어요. 마이크에 가까이서 다시 녹음해 보세요.'),
    tooBig: L(`File is too large (max ${Math.round(MAX_BYTES / 1048576)} MB).`, `파일이 너무 커요(최대 ${Math.round(MAX_BYTES / 1048576)}MB).`),
    tooLong: L(`Audio is too long (max ${MAX_SECONDS} seconds).`, `음성이 너무 길어요(최대 ${MAX_SECONDS}초).`),
    decode: L('This audio file could not be read. Try another file or record again.', '이 음성 파일을 읽지 못했어요. 다른 파일을 쓰거나 다시 녹음해 보세요.'),
    model: L('The speech model could not be loaded. The first use needs an internet connection to download it (once). Check your connection and try again.', '음성 인식 모델을 불러오지 못했어요. 처음 한 번은 인터넷 연결로 내려받아야 해요. 연결을 확인하고 다시 해 보세요.'),
  };

  if (mode) {
    const lesson: PracticeSet = {
      id: `listen/${mode.kind}`,
      title: { en: 'Listen & Learn', ko: '듣고 배우기' },
      items: mode.items.map((l) => ({ text: l.text, en: l.tr })),
    };
    return (
      <>
        <p className="sr-crumb"><a href="#/listen" onClick={(e) => { e.preventDefault(); setMode(null); setResult(null); }}>← {L('Listen & Learn', '듣고 배우기')}</a></p>
        <h1>{mode.kind === 'dictation' ? L('Dictation', '받아쓰기') : L('Type it', '따라 치기')}</h1>
        {mode.kind === 'dictation' && <p className="lead">{L('Listen, then type what you hear. Letters appear as you get them right.', '듣고 들리는 대로 쳐 보세요. 맞게 치면 글자가 나타나요.')}</p>}
        {result ? (
          <section className="card result" aria-live="polite">
            <FinaleFX />
            <h2>{L('Done!', '완료!')}</h2>
            <p className="stars">{'★'.repeat(result.r.stars)}{'☆'.repeat(3 - result.r.stars)}</p>
            <p>{L('Speed', '속도')}: <b>{result.r.speed}</b> WPM · <b>{cpm(result.r.jamo ?? 0, result.r.seconds)}</b> {L('keystrokes/min', '타/분')} · {L('Accuracy', '정확도')}: <b>{result.r.accuracy}%</b> · {L('Time', '시간')}: <b>{result.r.seconds}s</b> · {L('Combo', '콤보')}: <b>{result.r.maxCombo ?? 0}</b></p>
            <p className={result.a.leveledUp ? 'ok-text levelup' : 'muted'} role="status">
              +{result.a.gained} XP · Lv {result.a.after.level} {loc(LEVEL_TITLES[result.a.after.level - 1], lang)}
              {result.a.leveledUp && ` — ${L('Level up!', '레벨 업!')}`}
              {result.a.streak > 1 && ` · 🔥 ${result.a.streak}${L(' days', '일 연속')}`}
            </p>
            <p className="row">
              <button className="btn ghost" onClick={() => setResult(null)}>{L('Again', '다시')}</button>
              <button className="btn primary" onClick={() => { setMode(null); setResult(null); }}>{L('Back to lines', '문장으로 돌아가기')}</button>
            </p>
          </section>
        ) : (
          <Practice
            key={mode.kind + mode.items.length}
            lesson={lesson}
            showRoman={loadRoman()}
            blind={mode.kind === 'dictation'}
            onDone={(r) => setResult({ r, a: awardResult(r) })}
            extra={(_, i) => (
              <p className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
                <button type="button" className="btn ghost sm" onClick={() => play(mode.items[i])}>🔊 {L('Play', '듣기')}</button>
              </p>
            )}
          />
        )}
        {url && <audio ref={audioRef} src={url} onTimeUpdate={(e) => { if (stopAt.current !== null && e.currentTarget.currentTime >= stopAt.current) { e.currentTarget.pause(); stopAt.current = null; } }} />}
      </>
    );
  }

  const working = busy !== null;
  return (
    <>
      <p className="kicker">STARROAD · LISTEN &amp; LEARN</p>
      <h1>{L('Listen & Learn', '듣고 배우기')}</h1>
      <p className="lead">{L('Record Korean you want to understand (or upload audio). We turn it into Korean text, show the meaning in your language, and let you type and dictate it.', '이해하고 싶은 한국어를 녹음하거나 음성 파일을 올려 보세요. 한국어 글자로 바꾸고, 내 언어로 뜻을 보여 주고, 따라 치기와 받아쓰기로 이어져요.')}</p>

      <section className="card small" aria-label={L('Privacy', '개인정보')}>
        <p>🔒 {L('Your voice is processed on this device and is not uploaded. Only the Korean text is sent to the free translation service to get the meaning.', '목소리는 이 기기 안에서만 처리되고 업로드되지 않아요. 뜻을 찾을 때만 한국어 글자가 무료 번역 서비스로 전송돼요.')}</p>
        <p>🎙️ {L('Record your own voice or audio you have permission to use. Do not use copyrighted song lyrics.', '내 목소리나 사용 허락을 받은 음성만 쓰세요. 저작권이 있는 노래 가사는 쓰지 마세요.')}</p>
      </section>

      <section className="card form wide">
        <label>
          {L('Show meaning in', '뜻을 보여 줄 언어')}
          <select value={target} onChange={(e) => { setTarget(e.target.value); try { localStorage.setItem(K_LANG, e.target.value); } catch { /* ignore */ } }}>
            {TARGET_LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </label>
        <p className="row">
          {!recording ? (
            <button className="btn primary" onClick={() => void startRec()} disabled={working}>🎙️ {L('Record', '녹음하기')}</button>
          ) : (
            <button className="btn primary" onClick={() => rec.current?.state === 'recording' && rec.current.stop()}>⏹ {L('Stop', '멈추기')} · {secs}s / {MAX_SECONDS}s</button>
          )}
          <label className="btn ghost" style={{ cursor: 'pointer' }}>
            📁 {L('Upload audio', '음성 파일 올리기')}
            <input type="file" accept="audio/*" hidden disabled={working || recording} onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <button className="btn ghost" onClick={useExample} disabled={working || recording}>{L('Try an example', '예시로 해 보기')}</button>
        </p>
        {url && !recording && (
          <>
            <audio controls src={url} ref={audioRef} onTimeUpdate={(e) => { if (stopAt.current !== null && e.currentTarget.currentTime >= stopAt.current) { e.currentTarget.pause(); stopAt.current = null; } }} style={{ width: '100%' }} />
            <button className="btn primary" onClick={() => void transcribe()} disabled={working}>{L('Turn into text', '글자로 바꾸기')}</button>
          </>
        )}
        {working && (
          <p role="status" className="muted">
            {busy === 'decode' ? L('Reading audio…', '음성을 읽는 중…') : busy && busy.phase === 'download'
              ? L(`Downloading the speech model (first time only)… ${busy.percent ?? 0}%`, `음성 인식 모델 내려받는 중(처음 한 번만)… ${busy.percent ?? 0}%`)
              : L('Listening… this can take a little while on a phone.', '듣는 중… 휴대폰에서는 조금 걸릴 수 있어요.')}
          </p>
        )}
        {err && <p className="err" role="alert">{errText[err] ?? errText.model}</p>}
      </section>

      {lines && (
        <section className="card" aria-labelledby="ls-h">
          <h2 id="ls-h">{L('Your lines', '내 문장')}{example && <span className="muted small"> · {L('Example data', '예시 데이터')}</span>}</h2>
          {trNote && <p className="err small" role="status">{trNote === 'quota' ? L('Translation quota reached for today. The Korean text is still usable.', '오늘 번역 한도에 도달했어요. 한국어 글자는 그대로 쓸 수 있어요.') : L('Could not get the meaning (offline?). The Korean text is still usable.', '뜻을 가져오지 못했어요(오프라인?). 한국어 글자는 그대로 쓸 수 있어요.')}</p>}
          <ol className="pairs">
            {lines.map((l, i) => (
              <li key={i}>
                <span lang="ko" style={{ fontSize: 20, fontWeight: 700 }}>{l.text}</span>
                <span className="muted small">{l.tr ?? (trNote ? '—' : L('translating…', '번역 중…'))}</span>
                <span className="row">
                  <button className="btn ghost sm" onClick={() => play(l)} aria-label={`${L('Play', '듣기')}: ${l.text}`}>🔊</button>
                  <button className="btn ghost sm" onClick={() => begin('type', [l])}>{L('Type it', '따라 치기')}</button>
                  <button className="btn ghost sm" onClick={() => begin('dictation', [l])}>{L('Dictation', '받아쓰기')}</button>
                </span>
              </li>
            ))}
          </ol>
          <p className="row">
            <button className="btn primary" onClick={() => begin('type', lines)}>{L('Type all', '모두 따라 치기')}</button>
            <button className="btn primary" onClick={() => begin('dictation', lines)}>{L('Dictate all', '모두 받아쓰기')}</button>
            <button className="btn ghost" onClick={saveSet} disabled={saved}>{saved ? L('Saved to My Sentence', '내 문장에 저장됨') : L('Save', '저장')}</button>
          </p>
        </section>
      )}
    </>
  );
}
