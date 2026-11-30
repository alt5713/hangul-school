import { BEAUTIFUL_SETS, beautifulItems, beautifulLessonId, getBeautiful } from '../data/beautiful';
import { PracticeRunner } from '../components/PracticeRunner';
import { bestCpm, loadResults } from '../lib/storage';
import { useLang, tr, loc, trf } from '../lib/i18n';

/** 낯설고 예쁜 우리말: word cards (meaning + example), then typing each word and its example sentence. */
export function BeautifulListPage() {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const results = loadResults();
  return (
    <>
      <p className="kicker">{L('BEAUTIFUL KOREAN', '예쁜 우리말')}</p>
      <h1>{L('Unfamiliar, beautiful Korean words', '낯설고 예쁜 우리말')}</h1>
      <p className="lead">{L('Korean words for ideas that many languages have no single word for. Read the meaning and an example, then type the word and the sentence.', '다른 나라 말로는 한 낱말로 옮기기 어려운 한국어 낱말이에요. 뜻과 예문을 읽고, 낱말과 문장을 쳐 봐요.')}</p>
      {BEAUTIFUL_SETS.map((s) => {
        const best = bestCpm(results.filter((r) => r.lessonId === beautifulLessonId(s)));
        return (
          <section key={s.id} aria-labelledby={`bs-${s.id}`} style={{ marginTop: 18 }}>
            <h2 id={`bs-${s.id}`}>{loc(s.title, lang)}</h2>
            <p className="row">
              <a className="btn primary" href={`#/beautiful/${s.id}`} data-testid={`beautiful-start-${s.id}`}>
                {trf(lang, 'Type these {n} words and sentences', '낱말 {n}개와 예문 치기', { n: s.words.length })} →
              </a>
              {best > 0 && <span className="sr-badge">{L('Best', '최고')} {best} {L('keys/min', '타/분')}</span>}
            </p>
            <ul className="hub-grid word-cards" data-testid={`beautiful-cards-${s.id}`}>
              {s.words.map((w) => (
                <li key={w.word}>
                  <div className="hub-card word-card">
                    <h3 lang="ko" className="wc-word">{w.word}</h3>
                    <p lang="ko" className="wc-ko">{w.ko}</p>
                    <p className="wc-en">{w.en}</p>
                    <p lang="ko" className="wc-ex">“{w.example}”</p>
                    <p className="wc-ex-en">{w.exampleEn}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="muted small" data-testid="beautiful-source">{L('Source', '출처')}: {loc(s.source, lang)} · {s.written}</p>
          </section>
        );
      })}
    </>
  );
}

export function BeautifulPracticePage({ id }: { id: string }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const set = getBeautiful(id);
  const back = <p className="sr-crumb"><a href="#/beautiful">← {L('Beautiful Korean words', '낯설고 예쁜 우리말')}</a></p>;
  if (!set) return <>{back}<p>{L('Text not found.', '글을 찾을 수 없어요.')}</p></>;
  const nxt = BEAUTIFUL_SETS[BEAUTIFUL_SETS.indexOf(set) + 1];
  return (
    <>
      {back}
      <p className="kicker">{L('BEAUTIFUL KOREAN', '예쁜 우리말')}</p>
      <h1>{loc(set.title, lang)}</h1>
      <p className="muted small">{L('Type the word, then its example sentence. Turn on “Meaning” to see what it means.', '낱말을 치고 이어서 예문을 쳐요. "뜻 보기"를 켜면 뜻이 나와요.')}</p>
      <PracticeRunner
        key={set.id}
        set={{ id: beautifulLessonId(set), title: set.title, items: beautifulItems(set) }}
        mode="words"
        preview={1}
        next={nxt && <a className="btn primary" href={`#/beautiful/${nxt.id}`}>{L('Next', '다음')} → {loc(nxt.title, lang)}</a>}
      />
      <p className="muted small">{L('Source', '출처')}: {loc(set.source, lang)} · {set.written}</p>
    </>
  );
}
