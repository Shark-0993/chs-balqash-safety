import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectKaraganda, selectRestrictions } from '../server/qaj-utils.js';
import handler from '../api/road-conditions.js';

test('keeps only explicit Karaganda-region restriction notices', () => {
  const item = (gid, message, closed = 1) => ({ gid, attributes: { name_ru: 'Екатеринбург — Алматы', message_ru: message, closed } });
  const data = { features: [item(1, 'В Карагандинской области ограничено движение'), item(2, 'Караганда — Балхаш'), item(3, 'В Карагандинской области открыто движение', 0), item(4, 'В Акмолинской области ограничено движение'), item(5, 'Қарағанды облысында қозғалыс шектелді')] };
  assert.deepEqual(selectKaraganda(data).map(item => item.id), ['1', '5']);
  assert.throws(() => selectKaraganda({}));
});

test('fails closed when the upstream service is unavailable', async () => {
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('offline'); };
  const result = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, status(value) { this.statusCode = value; return this; }, json(body) { this.body = body; return this; } };
  try { await handler({ method: 'GET' }, result); assert.equal(result.statusCode, 502); assert.equal(result.body.error, 'source_unavailable'); assert.equal(result.headers['Cache-Control'], 'no-store'); }
  finally { globalThis.fetch = oldFetch; }
});

test('includes restrictions from all regions without presenting open roads as closed', () => {
  const data = { features: [
    { gid: 1, attributes: { closed: 1, message_ru: 'Ограничение в Акмолинской области' } },
    { gid: 2, attributes: { closed: 2, message_ru: 'Ограничение в Карагандинской области' } },
    { gid: 3, attributes: { closed: 0, message_ru: 'Открыто движение' } },
  ] };
  assert.deepEqual(selectRestrictions(data).map(x => x.id), ['1', '2']);
});
