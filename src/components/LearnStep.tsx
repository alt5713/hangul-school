import { type Unit, vowelSound } from '../data/curriculum';
import { JAMO_NAMES, compose } from '../lib/jamo';
import { romanize } from '../lib/romanize';
import { speak } from '../lib/speak';
import { useLang, tr, loc } from '../lib/i18n';

const SOUND: Record<string, string> = {
  ㄱ: 'g / k', ㄴ: 'n', ㄷ: 'd / t', ㄹ: 'r / l', ㅁ: 'm', ㅂ: 'b / p', ㅅ: 's', ㅇ: 'silent · ng', ㅈ: 'j', ㅊ: 'ch',
  ㅋ: 'k', ㅌ: 't', ㅍ: 'p', ㅎ: 'h', ㄲ: 'kk', ㄸ: 'tt', ㅃ: 'pp', ㅆ: 'ss', ㅉ: 'jj',
  ㅏ: 'a', ㅓ: 'eo', ㅗ: 'o', ㅜ: 'u', ㅡ: 'eu', ㅣ: 'i', ㅑ: 'ya', ㅕ: 'yeo', ㅛ: 'yo', ㅠ: 'yu', ㅐ: 'ae', ㅔ: 'e',
  ㅒ: 'yae', ㅖ: 'ye', ㅘ: 'wa', ㅙ: 'wae', ㅚ: 'oe', ㅝ: 'wo', ㅞ: 'we', ㅟ: 'wi', ㅢ: 'ui',
};

export function LearnStep({ unit }: { unit: Unit }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  const chart = unit.chart;

  return (
    <>
      {unit.notes && (
        <section className="card cta">
          <h2>{L('Key points', '핵심 정리')}</h2>
          <ul className="notes">{unit.notes.map((n, i) => <li key={i}>{loc(n, lang)}</li>)}</ul>
        </section>
      )}

      {unit.letters?.length ? (
        <section>
          <h2>{L('New letters', '새로 배울 글자')}</h2>
          <ul className="hub-grid letter-grid">
            {unit.letters.map((c) => {
              const name = JAMO_NAMES[c]?.ko ?? vowelSound(c);
              return (
                <li key={c}>
                  <button className="hub-card letter" onClick={() => speak(name)} aria-label={`${c} ${name}`}>
                    <span className={`big ${JAMO_NAMES[c] || c === 'ㅇ' ? '' : 'vow'}`} lang="ko">{c}</span>
                    <span className="nm" lang="ko">{name}</span>
                    <span className="rm">{JAMO_NAMES[c]?.roman ? `${JAMO_NAMES[c].roman} · ` : ''}{SOUND[c]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {chart && (
        <section style={{ marginTop: 20 }}>
          <h2>{chart.vowel ? L('Batchim chart', '받침표') : L('Syllable chart', '음절표')}</h2>
          <p className="muted small">{L('Tap a block to hear it.', '글자를 누르면 소리가 나요.')}</p>
          <div className="table-wrap">
            <table className="chart" lang="ko">
              <thead>
                <tr><th></th>{chart.cols.map((c) => <th key={c}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {chart.rows.map((r) => (
                  <tr key={r}>
                    <th>{r}</th>
                    {chart.cols.map((c) => {
                      const s = chart.vowel ? compose(r, chart.vowel, c) : compose(r, c);
                      return (
                        <td key={c}>
                          <button className="cell" onClick={() => speak(s)}>
                            {s}
                            <small>{romanize(s)}</small>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section style={{ marginTop: 20 }}>
        <h2>{unit.kind === 'hangul' || unit.kind === 'words' ? L('Words', '단어') : L('Sentences', '문장')}</h2>
        <ul className="vocab">
          {unit.words.map((w) => (
            <li key={w.text}>
              <button className="vocab-row" onClick={() => speak(w.text)}>
                <span className="ko" lang="ko">{w.text}</span>
                <span className="rm">{w.roman ?? romanize(w.text)}</span>
                <span className="en">{w.en}</span>
                <span aria-hidden="true">🔊</span>
              </button>
            </li>
          ))}
        </ul>
        {unit.level === 1 && (
          <p className="muted small">{L('Romanization is a reading aid only. Trust your ears and the Hangul.', '로마자는 참고용이에요. 소리와 한글을 믿으세요.')}</p>
        )}
      </section>
    </>
  );
}
