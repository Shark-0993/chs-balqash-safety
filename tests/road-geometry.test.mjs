import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoadFeatures } from '../server/road-geometry.js';
import handler from '../api/road-conditions.js';

const feature = (id, closed, geometry) => ({ type: 'Feature', id: `road.${id}`, properties: { row_id: id, closed, name_ru: 'Трасса', message_ru: 'Ограничение' }, geometry });
const geometry = { type: 'MultiLineString', coordinates: [[[73, 46], [74, 47]]] };
test('uses real line geometry, ignores open roads and reports missing geometry', () => {
  const result = parseRoadFeatures({ type: 'FeatureCollection', numberMatched: 4, features: [feature(1, 1, geometry), feature(2, 0, geometry), feature(3, 2, null)] });
  assert.equal(result.records.length, 2);
  assert.deepEqual(result.records[0].geometry, geometry);
  assert.equal(result.records[1].geometry, null);
  assert.equal(result.missingGeometry, 1);
  assert.equal(result.limitReached, true);
});
test('does not draw malformed or missing source geometry', () => {
  const result = parseRoadFeatures({ type: 'FeatureCollection', features: [feature(1, 1, { type: 'LineString', coordinates: [[181, 46], [74, 47]] })] });
  assert.equal(result.records[0].geometry, null);
  assert.throws(() => parseRoadFeatures({}));
});
test('empty collection is not confused with an unavailable source', () => {
  assert.deepEqual(parseRoadFeatures({ type: 'FeatureCollection', features: [], numberMatched: 0 }), { records: [], missingGeometry: 0, limitReached: false });
});
test('source errors fail closed', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('offline'); };
  const res = { setHeader() {}, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  try { await handler({ method: 'GET' }, res); assert.equal(res.statusCode, 502); assert.equal(res.body.error, 'source_unavailable'); }
  finally { globalThis.fetch = original; }
});
