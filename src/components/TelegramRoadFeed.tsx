import { useEffect, useState } from 'react';

type Lang = 'ru' | 'kk' | 'en';
type Post = { id: string; text: string; publishedAt: string; url: string };
type Feed = { posts: Post[]; fetchedAt: string };
const copy = {
  ru: { title: 'Сообщения КазАвтоЖола в Telegram', note: 'Последние публикации канала по Казахстану, включая открытия и закрытия. Это лента сообщений, а не список действующих ограничений: более позднее сообщение может изменить ситуацию. Проверяйте карту и звоните 1403.', error: 'Не удалось загрузить сообщения. Откройте официальный канал или позвоните 1403.', loading: 'Загрузка сообщений…', media: 'Сообщение содержит материалы: откройте публикацию.', link: 'Открыть публикацию', channel: 'Официальный канал', fetched: 'Лента получена' },
  kk: { title: 'ҚазАвтоЖолдың Telegram хабарламалары', note: 'Қазақстан бойынша арнаның соңғы жазбалары, оның ішінде жолдардың ашылуы мен жабылуы. Бұл қолданыстағы шектеулер тізімі емес: кейінгі хабарлама жағдайды өзгертуі мүмкін. Картаны тексеріп, 1403 нөміріне қоңырау шалыңыз.', error: 'Хабарламаларды жүктеу мүмкін болмады. Ресми арнаны ашыңыз немесе 1403 нөміріне қоңырау шалыңыз.', loading: 'Хабарламалар жүктелуде…', media: 'Жазбада медиа бар: жарияланымды ашыңыз.', link: 'Жарияланымды ашу', channel: 'Ресми арна', fetched: 'Лента алынды' },
  en: { title: 'QazAvtoJol Telegram updates', note: 'Latest posts from across Kazakhstan, including openings and closures. This is a message feed, not a list of current restrictions: later updates may change the situation. Check the map and call 1403.', error: 'Updates could not be loaded. Open the official channel or call 1403.', loading: 'Loading updates…', media: 'This post contains media: open the original.', link: 'Open post', channel: 'Official channel', fetched: 'Feed retrieved' },
};
export function TelegramRoadFeed({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const [data, setData] = useState<Feed | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch('/api/road-telegram', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Unavailable');
        const feed = await response.json();
        if (!Array.isArray(feed.posts) || !feed.posts.length || !feed.fetchedAt) throw new Error('Invalid feed');
        if (!controller.signal.aborted) { setData(feed); setError(false); }
      } catch { if (!controller.signal.aborted) { setData(null); setError(true); } }
    };
    load(); const timer = setInterval(load, 300000);
    return () => { controller.abort(); clearInterval(timer); };
  }, []);
  const format = (date: string) => new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Almaty', dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
  return <section className="mt-6 rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-6">
    <h2 className="text-xl font-bold">{t.title}</h2><p className="mt-2 text-sm text-slate-300">{t.note}</p>
    <a href="https://t.me/qazavtojol" target="_blank" rel="noopener noreferrer" className="inline-block mt-3 text-sky-300 underline">{t.channel} ↗</a>
    <div aria-live="polite" className="mt-4">{error ? <p className="text-amber-300">{t.error}</p> : !data ? <p>{t.loading}</p> : <>
      <p className="text-xs text-slate-300 mb-3">{t.fetched}: {format(data.fetchedAt)}</p>
      <ul className="space-y-3">{data.posts.map(post => <li key={post.id} className="bg-slate-950/70 rounded-xl p-4">
        <time dateTime={post.publishedAt} className="text-xs text-slate-300">{format(post.publishedAt)} · UTC+5</time>
        <p className="mt-2 text-sm text-slate-200 whitespace-pre-line break-words">{post.text || t.media}</p>
        <a href={post.url} target="_blank" rel="noopener noreferrer" className="inline-block mt-3 text-sky-300 underline text-sm">{t.link} ↗</a>
      </li>)}</ul>
    </>}</div>
  </section>;
}
