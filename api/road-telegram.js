import { parseTelegramPosts } from '../server/telegram-utils.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  try {
    const response = await fetch('https://t.me/s/qazavtojol', { headers: { Accept: 'text/html' }, redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Telegram unavailable');
    const html = await response.text();
    if (html.length > 4 * 1024 * 1024) throw new Error('Response too large');
    return res.status(200).json({ posts: parseTelegramPosts(html), fetchedAt: new Date().toISOString() });
  } catch (error) {
    console.error('Telegram feed unavailable:', error instanceof Error ? error.message : 'unknown error');
    return res.status(502).json({ error: 'source_unavailable' });
  }
}
