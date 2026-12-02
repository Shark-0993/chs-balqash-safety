import { load } from 'cheerio';

// Public channel posts are presented verbatim, not interpreted as a current road status.
export function parseTelegramPosts(html) {
  const $ = load(html);
  const posts = [];
  $('.tgme_widget_message[data-post]').each((_, el) => {
    const post = $(el).attr('data-post') || '';
    if (!/^qazavtojol\/\d+$/.test(post)) return;
    const date = $(el).find('time[datetime]').first().attr('datetime');
    if (!date || Number.isNaN(Date.parse(date))) return;
    const body = $(el).find('.tgme_widget_message_text').first();
    body.find('br').replaceWith('\n');
    const text = body.text().trim().slice(0, 12000);
    // Media-only posts can contain road information, so preserve the link even without text.
    posts.push({ id: post.split('/')[1], text, publishedAt: date, url: `https://t.me/${post}` });
  });
  if (!posts.length) throw new Error('Telegram response has no recognisable posts');
  return posts.reverse().slice(0, 20);
}
