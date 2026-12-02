import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { transform } from 'esbuild';

const source = await readFile(new URL('../src/utils/season.ts', import.meta.url), 'utf8');
const { code } = await transform(source, { loader: 'ts', format: 'esm' });
const { getSeason } = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

test('season boundaries use Kazakhstan UTC+5, not the visitor timezone', () => {
  const cases = [
    ['2026-02-28T18:59:59Z', 'winter'], // March 1 starts
    ['2026-03-01T18:59:59Z', 'winter'],
    ['2026-03-01T19:00:00Z', 'fishing'], // March 2
    ['2026-06-30T18:59:59Z', 'fishing'],
    ['2026-06-30T19:00:00Z', 'summer'], // July 1
    ['2026-08-31T18:59:59Z', 'summer'],
    ['2026-08-31T19:00:00Z', 'fishing'], // September 1
    ['2026-11-30T18:59:59Z', 'fishing'],
    ['2026-11-30T19:00:00Z', 'winter'], // December 1
    ['2027-01-01T00:00:00Z', 'winter'],
    ['2028-02-29T12:00:00Z', 'winter'], // leap year
  ];
  for (const [date, expected] of cases) assert.equal(getSeason(new Date(date)), expected, date);
});
