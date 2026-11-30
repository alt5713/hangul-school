import { KIND_LABEL, LEVEL_LABEL, TEXT_SETS, getText, textLessonId, type TextKind } from '../data/texts';
import { PracticeRunner } from '../components/PracticeRunner';
import { bestCpm, loadResults } from '../lib/storage';
import { useLang, tr, loc, trf } from '../lib/i18n';

const KINDS: TextKind[] = ['words', 'short', 'long'];

export function PracticeListPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const results = loadResults();
  return (
    <>
      <p className="kicker">{L('TYPING PRACTICE', '글 연습')}</p>
      <h1>{L('Words, short sentences, long texts', '낱말 · 짧은 글 · 긴 글')}</h1>
      <p className="lead">{L('Each list goes from easy to hard: no final consonants, then final consonants, then double finals and Shift letters.', '목록마다 쉬운 것부터: 받침 없음 → 받침 → 겹받침·쌍자음 순서예요.')}</p>
      <a className="hub-card cta beautiful-cta" href="#/beautiful" data-testid="beautiful-link">
        <p className="kicker">{L('NEW', '새 코너')}</p>
        <h2>{L('Unfamiliar, beautiful Korean words', '낯설고 예쁜 우리말')}</h2>
        <p lang="ko">윤슬 · 여우비 · 시나브로 · 설렘 …</p>
        <p>{L('Words with no exact match in other languages, with meanings and short example sentences.', '다른 말로 옮기기 어려운 낱말을 뜻과 짧은 예문과 함께 쳐 봐요.')}</p>
      </a>
      {KINDS.map((k) => (
        <section key={k} aria-labelledby={`k-${k}`}>
          <h2 id={`k-${k}`} style={{ marginTop: 18 }}>{loc(KIND_LABEL[k], lang)}</h2>
          <ul className="hub-grid">
            {TEXT_SETS.filter((t) => t.kind === k).map((t) => {
              const best = bestCpm(results.filter((r) => r.lessonId === textLessonId(t)));
              return (
                <li key={t.id}>
                  <a className="hub-card" href={`#/${t.kind}/${t.id}`}>
                    <p className="kicker">{loc(LEVEL_LABEL[t.level], lang)}</p>
                    <h2 lang={lang === 'ko' ? 'ko' : undefined}>{loc(t.title, lang)}</h2>
                    <p>{trf(lang, '{n} items', '{n}개', { n: t.items.length })}</p>
                    <span className="sr-badge">{best ? `${L('Best', '최고')} ${best} ${L('keys/min', '타/분')}` : L('Not tried yet', '아직 안 했어요')}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}

export function TextPracticePage({ kind, id }: { kind: string; id: string }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const set = getText(kind, id);
  const back = <p className="sr-crumb"><a href="#/practice">← {L('All texts', '글 연습 목록')}</a></p>;
  if (!set) return <>{back}<p>{L('Text not found.', '글을 찾을 수 없어요.')}</p></>;
  const same = TEXT_SETS.filter((t) => t.kind === set.kind);
  const nxt = same[same.indexOf(set) + 1] ?? TEXT_SETS[TEXT_SETS.indexOf(set) + 1];
  return (
    <>
      {back}
      <p className="kicker">{loc(KIND_LABEL[set.kind], lang)} · {loc(LEVEL_LABEL[set.level], lang)}</p>
      <h1>{loc(set.title, lang)}</h1>
      {set.kind === 'long' && (
        <details className="card small">
          <summary>{L('Read the whole text first', '전체 글 먼저 읽기')}</summary>
          <p lang="ko" className="passage-text">{set.items.map((i) => i.text).join(' / ')}</p>
        </details>
      )}
      <PracticeRunner
        key={set.id}
        set={{ id: textLessonId(set), title: set.title, items: set.items }}
        mode={set.kind}
        preview={set.kind === 'long' ? 2 : set.kind === 'words' ? 3 : 1}
        next={nxt && <a className="btn primary" href={`#/${nxt.kind}/${nxt.id}`}>{L('Next', '다음')} → {loc(nxt.title, lang)}</a>}
      />
      <p className="muted small" data-testid="text-source">{L('Source', '출처')}: {loc(set.source, lang)} · {set.written}</p>
    </>
  );
}
