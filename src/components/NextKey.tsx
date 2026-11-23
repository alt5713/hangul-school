import type { Guide } from '../lib/guide';
import { FINGERS, hintFor } from '../lib/fingers';
import { useLang, tr, trf, loc } from '../lib/i18n';

/**
 * One line under the practice box that never disappears while an item is open (MindLens IX-1 / VII-1):
 * the next key (also for a space or a final consonant), or after a typo the wrong letter and where to go back to.
 * It does not depend on the picture keyboard, so it also stays on phones where that keyboard is hidden.
 */
export function NextKey({ guide }: { guide: Guide }) {
  const { lang } = useLang();
  const L = (en: string, ko: string) => tr(lang, en, ko);
  if (guide.kind === 'done') return <p className="nk" data-testid="next-key" aria-hidden="true">&nbsp;</p>;
  if (guide.kind === 'fix')
    return (
      <p className="nk is-fix" data-testid="next-key" data-kind="fix" lang={lang === 'ko' ? 'ko' : undefined}>
        <kbd className="nk-key">⌫</kbd>
        <span>
          {trf(lang, 'Letter {n} ({w}) is wrong. Delete back to it and type again from “{b}”.', '{n}번째 글자({w})가 틀렸어요. 지우고 “{b}”부터 다시 쳐요.', {
            n: guide.wrongAt + 1,
            w: guide.wrongChar,
            b: guide.backChar === ' ' ? '␣ Space' : guide.backChar,
          })}
        </span>
      </p>
    );
  const { slot } = guide;
  const hint = hintFor(slot.jamo);
  if (guide.kind === 'space')
    return (
      <p className="nk" data-testid="next-key" data-kind="space">
        <span className="nk-label">{L('Next', '다음')}</span>
        <kbd className="nk-key nk-space">Space ␣</kbd>
        <span>{L('space between words · thumb', '띄어쓰기 · 엄지')}</span>
      </p>
    );
  const role =
    slot.role === 'jong'
      ? slot.whole
        ? trf(lang, 'double final {w}, key {i} of {n}', '겹받침 {w}의 {i}/{n}', { w: slot.whole, i: slot.part ?? 1, n: slot.parts ?? 2 })
        : L('final consonant (받침)', '받침')
      : slot.role === 'jung'
        ? slot.whole
          ? trf(lang, 'vowel {w}, key {i} of {n}', '겹모음 {w}의 {i}/{n}', { w: slot.whole, i: slot.part ?? 1, n: slot.parts ?? 2 })
          : L('vowel', '모음')
        : slot.role === 'cho'
          ? L('first consonant', '첫소리')
          : '';
  return (
    <p className="nk" data-testid="next-key" data-kind="key" data-role={slot.role}>
      <span className="nk-label">{L('Next', '다음')}</span>
      <kbd className="nk-key" lang="ko">{slot.jamo}</kbd>
      <span>
        {role}
        {hint && (
          <>
            {role ? ' · ' : ''}
            <span className="kb-hint-key">{hint.shift ? 'Shift + ' : ''}{hint.key.toUpperCase()}</span>
            {' · '}
            {loc(FINGERS[hint.finger].name, lang)}
          </>
        )}
      </span>
    </p>
  );
}
