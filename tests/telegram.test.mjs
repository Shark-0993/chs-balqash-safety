import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTelegramPosts } from '../server/telegram-utils.js';
import handler from '../api/road-telegram.js';

test('extracts original text, timestamp and safe channel links including media-only posts', () => {
  const html = `<div class="tgme_widget_message" data-post="qazavtojol/1"><div class="tgme_widget_message_text">Закрытие<br>дороги &amp; участки</div><time datetime="2026-01-01T10:00:00Z"></time></div><div class="tgme_widget_message" data-post="qazavtojol/2"><time datetime="2026-01-02T10:00:00Z"></time></div><div class="tgme_widget_message" data-post="other/3"><time datetime="2026-01-02T10:00:00Z"></time></div>`;
  const posts = parseTelegramPosts(html);
  assert.deepEqual(posts.map(p => p.id), ['2', '1']);
  assert.equal(posts[1].text, 'Закрытие\nдороги & участки');
  assert.equal(posts[0].url, 'https://t.me/qazavtojol/2');
  assert.throws(() => parseTelegramPosts('<html></html>'));
});

test('Telegram failure returns unavailable without stale data', async () => {
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('offline'); };
  const res = { setHeader() {}, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  try { await handler({ method: 'GET' }, res); assert.equal(res.statusCode, 502); assert.equal(res.body.error, 'source_unavailable'); }
  finally { globalThis.fetch = oldFetch; }
});
