import { describe, expect, it } from 'vitest';
import { TOPIK_ITEMS } from '../src/data/topikWriting';
import {
  buildResult, countChars, formatClock, isExpired, jamoPerMinute, keyboardCheckState, metTarget, rangeStatus, remainingMs, topikCsvRow,
} from '../src/lib/topik';
import { CSV_HEAD, resultsToCsv } from '../src/lib/storage';

describe('character counting', () => {
  it('counts with and without spaces and ignores line breaks', () => {
    expect(countChars('안녕 하세요')).toEqual({ withSpaces: 6, withoutSpaces: 5 });
    expect(countChars('가나\n다 라\r\n마')).toEqual({ withSpaces: 6, withoutSpaces: 5 });
    expect(countChars('')).toEqual({ withSpaces: 0, withoutSpaces: 0 });
  });
  it('flags under / within / over the target range', () => {
    expect(rangeStatus(199, [200, 300])).toBe('under');
    expect(rangeStatus(200, [200, 300])).toBe('within');
    expect(rangeStatus(300, [200, 300])).toBe('within');
    expect(rangeStatus(301, [200, 300])).toBe('over');
  });
  it('typing speed is counted in jamo per minute', () => {
    // 가나다 = 6 jamo in 6 seconds = 60 per minute
    expect(jamoPerMinute('가나다', 6)).toBe(60);
    expect(jamoPerMinute('가 나 다', 6)).toBe(60);
  });
});

describe('timer and auto submit', () => {
  it('expires exactly at the deadline and never goes negative', () => {
    const deadline = 10_000;
    expect(isExpired(deadline, 9_999)).toBe(false);
    expect(isExpired(deadline, 10_000)).toBe(true);
    expect(remainingMs(deadline, 12_000)).toBe(0);
    expect(formatClock(50 * 60000)).toBe('50:00');
    expect(formatClock(61_000)).toBe('01:01');
  });
  it('an auto-submitted result is marked timedOut and keeps what was typed', () => {
    const r = buildResult({ itemId: 'essay-city', type: 'essay', answers: ['가'.repeat(650)], range: [600, 700], seconds: 600, timedOut: true, limitMin: 10 });
    expect(r.timedOut).toBe(true);
    expect(r.chars).toBe(650);
    expect(r.metTarget).toBe(true);
  });
  it('target check for each type', () => {
    expect(metTarget('describe', ['가'.repeat(150)], [200, 300])).toBe(false);
    expect(metTarget('essay', ['가'.repeat(701)], [600, 700])).toBe(false);
    expect(metTarget('fill', ['신청서를 냅니다', '친구를 만납니다'])).toBe(true);
    expect(metTarget('fill', ['네', ''])).toBe(false);
  });
});

describe('keyboard check', () => {
  it('idle, on track, wrong key, done', () => {
    expect(keyboardCheckState('')).toBe('idle');
    expect(keyboardCheckState('한')).toBe('ok');
    expect(keyboardCheckState('한국어능력시험')).toBe('done');
    expect(keyboardCheckState('hankukeo')).toBe('bad');
    expect(keyboardCheckState('한국어능력시험이')).toBe('bad');
  });
});

describe('CSV row', () => {
  const profile = { name: '=Kim, Jo', classCode: 'KOR101' };
  const r = buildResult({ itemId: 'desc-bike', type: 'describe', answers: ['가'.repeat(250)], range: [200, 300], seconds: 120, timedOut: false, limitMin: 20, now: new Date('2026-11-10T00:00:00Z') });
  it('has the same number of columns as the header and the requested fields', () => {
    const row = topikCsvRow(profile, r);
    const cols = row.match(/("([^"]|"")*"|[^,]*)(,|$)/g)!.filter((c) => c !== '').length;
    expect(cols).toBe(CSV_HEAD.length);
    expect(row).toContain('topik_writing,desc-bike,250,');
    expect(row.endsWith(',yes')).toBe(true);
    expect(row.startsWith(`"'=Kim, Jo",KOR101,topik/desc-bike,`)).toBe(true); // formula injection neutralised
  });
  it('is appended after lesson rows with the new columns', () => {
    const csv = resultsToCsv(profile, [], [topikCsvRow(profile, r)]).split('\n');
    expect(csv[0]).toBe(CSV_HEAD.join(','));
    expect(csv[0]).toContain('mode,item_id,chars,cpm,met_target');
    expect(csv).toHaveLength(2);
  });
});

describe('practice data', () => {
  it('has at least 3 original items per type with unique ids', () => {
    for (const t of ['fill', 'describe', 'essay'] as const) expect(TOPIK_ITEMS.filter((i) => i.type === t).length).toBeGreaterThanOrEqual(3);
    expect(new Set(TOPIK_ITEMS.map((i) => i.id)).size).toBe(TOPIK_ITEMS.length);
  });
  it('model answers fit the target range; fill items have two blanks', () => {
    for (const i of TOPIK_ITEMS) {
      if (i.type === 'fill') {
        expect(i.passage).toContain('{1}');
        expect(i.passage).toContain('{2}');
        expect(i.model).toHaveLength(2);
      } else {
        const n = countChars(i.model[0]).withSpaces;
        expect(n, i.id).toBeGreaterThanOrEqual(i.range![0]);
        expect(n, i.id).toBeLessThanOrEqual(i.range![1]);
      }
    }
  });
  it('describe items with sample numbers are labelled as example data', () => {
    for (const i of TOPIK_ITEMS.filter((x) => x.chart)) expect(i.chart!.title).toContain('예시 데이터');
  });
  it('avoids banned wording', () => {
    const all = JSON.stringify(TOPIK_ITEMS);
    for (const w of ['공식', 'official', '강제', '합격', '점수가 오']) expect(all).not.toContain(w);
  });
});
