import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';

type Lang = 'ru' | 'kk' | 'en';
type RecordItem = { id: string; name: string; message: string; restriction: number; startDate: string | null; endDate: string | null };
type Data = { records: RecordItem[]; fetchedAt: string };
const translations = {
  ru: { title: 'Ограничения на дорогах Карагандинской области', loading: 'Загрузка данных…', error: 'Не удалось загрузить данные КазАвтоЖола. Проверьте ситуацию у источника или по номеру 1403.', empty: 'Записей с указанием Карагандинской области не найдено. Это не означает, что дороги открыты.', note: 'Записи источника могут быть устаревшими или неполными: показаны только сообщения с явным указанием области. Перед поездкой проверьте карту и позвоните 1403.', fetched: 'Получено', link: 'Карта КазАвтоЖола', refresh: 'Обновить', types: ['Для всех видов транспорта', 'Для грузовых с прицепом', 'Для дизельного и общественного транспорта', 'Для легковых автомобилей'], start: 'Начало', end: 'Окончание по данным источника' },
  kk: { title: 'Қарағанды облысы жолдарындағы шектеулер', loading: 'Деректер жүктелуде…', error: 'ҚазАвтоЖол деректерін жүктеу мүмкін болмады. Жағдайды дереккөзден немесе 1403 нөмірінен тексеріңіз.', empty: 'Қарағанды облысы көрсетілген жазбалар табылмады. Бұл жолдар ашық дегенді білдірмейді.', note: 'Дереккөз жазбалары ескірген немесе толық болмауы мүмкін: тек облысы нақты көрсетілген хабарламалар беріледі. Жолға шығарда картаны тексеріп, 1403 нөміріне хабарласыңыз.', fetched: 'Алынды', link: 'ҚазАвтоЖол картасы', refresh: 'Жаңарту', types: ['Барлық көлік түрлері үшін', 'Тіркемесі бар жүк көлігі үшін', 'Дизель және қоғамдық көлік үшін', 'Жеңіл көлік үшін'], start: 'Басталуы', end: 'Дереккөздегі аяқталу уақыты' },
  en: { title: 'Road restrictions in Karaganda Region', loading: 'Loading data…', error: 'QazAvtoJol data could not be loaded. Check the source or call 1403.', empty: 'No records explicitly mentioning Karaganda Region were found. This does not mean roads are open.', note: 'Source records may be outdated or incomplete: only notices explicitly naming the region are shown. Check the map and call 1403 before travelling.', fetched: 'Retrieved', link: 'QazAvtoJol map', refresh: 'Refresh', types: ['All vehicles', 'Trucks with trailers', 'Diesel and public transport', 'Passenger cars'], start: 'Start', end: 'End as reported by source' },
};
export function RoadConditions({ lang }: { lang: Lang }) {
  const t = translations[lang];
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch('/api/road-conditions', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Unavailable');
        const value = await response.json();
        if (!Array.isArray(value.records) || typeof value.fetchedAt !== 'string' || Number.isNaN(Date.parse(value.fetchedAt))) throw new Error('Invalid response');
        if (!controller.signal.aborted) { setData(value); setError(false); }
      } catch { if (!controller.signal.aborted) { setData(null); setError(true); } }
    };
    load();
    const timer = setInterval(load, 300000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [revision]);
  const format = (value: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Almaty', dateStyle: 'short', timeStyle: 'short' }).format(date);
  };
  return <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-6">
    <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="text-xl font-bold">{t.title}</h2><button type="button" onClick={() => setRevision(v => v + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300"><RefreshCw size={16}/>{t.refresh}</button></div>
    <p className="text-sm text-slate-300 mt-3">{t.note}</p>
    <div className="mt-4" aria-live="polite">{error ? <p className="text-amber-300">{t.error}</p> : !data ? <p className="text-slate-300">{t.loading}</p> : <>
      <p className="text-xs text-slate-300 mb-4">{t.fetched}: {format(data.fetchedAt)} · QazAvtoJol</p>
      {data.records.length === 0 ? <p className="text-slate-300">{t.empty}</p> : <ul className="space-y-3">{data.records.map((item, i) => <li key={`${item.id}-${i}`} className="bg-slate-950/70 rounded-xl p-4"><p className="font-bold">{item.name || t.title}</p><p className="mt-1 text-amber-300 text-sm">{t.types[item.restriction - 1]}</p><p className="mt-2 text-slate-200 text-sm whitespace-pre-line">{item.message}</p>{item.startDate && <p className="mt-2 text-xs text-slate-300">{t.start}: {format(item.startDate)}</p>}{item.endDate && <p className="mt-1 text-xs text-slate-300">{t.end}: {format(item.endDate)}</p>}</li>)}</ul>}
    </>}</div>
    <a href="https://ru.qaj.kz/s/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-sky-300 underline underline-offset-4 mt-4">{t.link} <ExternalLink size={16}/></a>
  </section>;
}
