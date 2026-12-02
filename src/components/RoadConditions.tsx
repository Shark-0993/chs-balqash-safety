import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, RefreshCw } from 'lucide-react';

type Lang = 'ru' | 'kk' | 'en';
type RecordItem = { id: string; name: string; message: string; restriction: number; startDate: string | null; endDate: string | null; geometry: { type: 'MultiLineString'; coordinates: number[][][] } | null };
type Data = { records: RecordItem[]; fetchedAt: string; limitReached?: boolean; missingGeometry: number };
const translations = {
  ru: { title: 'Ограничения на дорогах Казахстана', loading: 'Загрузка данных…', error: 'Не удалось загрузить данные КазАвтоЖола. Проверьте ситуацию у источника или по номеру 1403.', empty: 'Записей об ограничениях не найдено. Это не означает, что дороги открыты.', note: 'Перед поездкой проверьте карту и позвоните 1403.', fetched: 'Получено', link: 'Карта КазАвтоЖола', refresh: 'Обновить', types: ['Для всех видов транспорта', 'Для грузовых с прицепом', 'Для дизельного и общественного транспорта', 'Для легковых автомобилей'], start: 'Начало', end: 'Окончание по данным источника' },
  kk: { title: 'Қазақстан жолдарындағы шектеулер', loading: 'Деректер жүктелуде…', error: 'ҚазАвтоЖол деректерін жүктеу мүмкін болмады. Жағдайды дереккөзден немесе 1403 нөмірінен тексеріңіз.', empty: 'Шектеулер туралы жазбалар табылмады. Бұл жолдар ашық дегенді білдірмейді.', note: 'Жолға шығарда картаны тексеріп, 1403 нөміріне хабарласыңыз.', fetched: 'Алынды', link: 'ҚазАвтоЖол картасы', refresh: 'Жаңарту', types: ['Барлық көлік түрлері үшін', 'Тіркемесі бар жүк көлігі үшін', 'Дизель және қоғамдық көлік үшін', 'Жеңіл көлік үшін'], start: 'Басталуы', end: 'Дереккөздегі аяқталу уақыты' },
  en: { title: 'Road restrictions in Kazakhstan', loading: 'Loading data…', error: 'QazAvtoJol data could not be loaded. Check the source or call 1403.', empty: 'No restriction records were found. This does not mean roads are open.', note: 'Check the map and call 1403 before travelling.', fetched: 'Retrieved', link: 'QazAvtoJol map', refresh: 'Refresh', types: ['All vehicles', 'Trucks with trailers', 'Diesel and public transport', 'Passenger cars'], start: 'Start', end: 'End as reported by source' },
};
export function RoadConditions({ lang }: { lang: Lang }) {
  const t = translations[lang];
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [slideIndex, setSlideIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const mapElement = useRef<HTMLDivElement | null>(null);
  const [mapError, setMapError] = useState(false);
  const [map, setMap] = useState<any>(null);
  useEffect(() => {
    let instance: any;
    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout>;
    const initialize = () => {
      if (cancelled || !mapElement.current) return;
      if (!window.L) {
        if (++attempts < 50) timer = setTimeout(initialize, 100);
        else setMapError(true);
        return;
      }
      instance = window.L.map(mapElement.current, { scrollWheelZoom: false }).setView([48.6, 73.7], 5);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(instance);
      setMap(instance);
    };
    initialize();
    return () => { cancelled = true; clearTimeout(timer); instance?.remove(); };
  }, []);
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
  useEffect(() => {
    if (!map || !window.L || !data) return;
    const group = window.L.layerGroup().addTo(map);
    const colors = ['#ef4444', '#eab308', '#f97316', '#a855f7'];
    for (const item of data.records) {
      if (!item.geometry) continue;
      const popup = document.createElement('div');
      const heading = document.createElement('strong'); heading.textContent = item.name || t.title;
      const type = document.createElement('p'); type.textContent = t.types[item.restriction - 1] || '';
      const message = document.createElement('p'); message.textContent = item.message;
      popup.append(heading, type, message);
      window.L.geoJSON({ type: 'Feature', properties: {}, geometry: item.geometry }, { style: { color: colors[item.restriction - 1], weight: 5, opacity: 0.95 } }).bindPopup(popup).addTo(group);
    }
    return () => { group.remove(); };
  }, [map, data, lang]);
  const activeIndex = data?.records.length ? Math.min(slideIndex, data.records.length - 1) : 0;
  const moveSlide = (direction: number) => {
    const count = data?.records.length || 0;
    if (count) setSlideIndex((activeIndex + direction + count) % count);
  };
  const format = (value: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Almaty', dateStyle: 'short', timeStyle: 'short' }).format(date);
  };
  return <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-6">
    <div className="flex flex-wrap justify-between items-center gap-3"><h2 className="text-xl font-bold">{t.title}</h2><button type="button" onClick={() => setRevision(v => v + 1)} className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300"><RefreshCw size={16}/>{t.refresh}</button></div>
    <div ref={mapElement} className="mt-4 h-72 sm:h-96 rounded-xl overflow-hidden bg-slate-800" role="region" aria-label={lang === 'kk' ? 'Қазақстан жолдарындағы шектеулер картасы' : lang === 'ru' ? 'Карта ограничений дорог Казахстана' : 'Map of road restrictions in Kazakhstan'} />
    <p className="text-xs text-slate-300 mt-2">{mapError ? (lang === 'kk' ? 'Карта жүктелмеді.' : lang === 'ru' ? 'Карту загрузить не удалось.' : 'Map failed to load.') : error ? (lang === 'kk' ? 'Шектеулер қабатын жүктеу мүмкін болмады. Карта жолдардың ашық екенін білдірмейді.' : lang === 'ru' ? 'Слой ограничений не загружен. Карта не означает, что дороги открыты.' : 'Restriction layer unavailable. The map does not mean roads are open.') : !data ? t.loading : (lang === 'kk' ? 'Сызықтар — ҚазАвтоЖол дерегіндегі қозғалыс шектеулері. Толығырақ көру үшін сызықты басыңыз.' : lang === 'ru' ? 'Линии — ограничения движения по данным КазАвтоЖола. Нажмите на участок для подробностей.' : 'Lines show QazAvtoJol traffic restrictions. Select a segment for details.')}</p>
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-200">{t.types.map((label, i) => <li key={label} className="flex items-center gap-1.5"><span aria-hidden="true" className="w-6 h-1 rounded" style={{ backgroundColor: ['#ef4444', '#eab308', '#f97316', '#a855f7'][i] }}/>{label}</li>)}</ul>
    {data && data.missingGeometry > 0 && <p className="text-amber-300 text-xs mt-2">{lang === 'kk' ? `Картада көрсетілмеген жазбалар: ${data.missingGeometry}.` : lang === 'ru' ? `Не отображены на карте из-за отсутствия геометрии: ${data.missingGeometry}.` : `Records not shown on the map due to missing geometry: ${data.missingGeometry}.`}</p>}
    <p className="mt-4 rounded-xl border border-amber-400/50 bg-amber-400/10 px-4 py-3 text-sm font-bold text-amber-200">{t.note}</p>
    <div className="mt-4" aria-live="polite">{error ? <p className="text-amber-300">{t.error}</p> : !data ? <p className="text-slate-300">{t.loading}</p> : <>
      <p className="text-xs text-slate-300 mb-4">{t.fetched}: {format(data.fetchedAt)} · QazAvtoJol</p>
      {data.limitReached && <p className="text-amber-300 mb-3">{lang === 'kk' ? 'Дереккөз жазбаларының шегіне жетті: тізім толық емес болуы мүмкін.' : lang === 'ru' ? 'Достигнут лимит записей источника: список может быть неполным.' : 'The source record limit was reached: the list may be incomplete.'}</p>}
      {data.records.length === 0 ? <p className="text-slate-300">{t.empty}</p> : <div aria-roledescription={lang === 'ru' ? 'слайдер' : lang === 'kk' ? 'слайдер' : 'carousel'} aria-label={t.title}>
        {(() => {
          const item = data.records[activeIndex];
          return <article key={`${item.id}-${activeIndex}`} className="bg-slate-950/70 rounded-xl p-4 sm:p-5" onTouchStart={event => { touchStart.current = event.touches[0]?.clientX ?? null; }} onTouchEnd={event => { const start = touchStart.current; touchStart.current = null; const end = event.changedTouches[0]?.clientX; if (start !== null && end !== undefined && Math.abs(end - start) > 60) moveSlide(end < start ? 1 : -1); }}>
            <p className="font-bold">{item.name || t.title}</p><p className="mt-1 text-amber-300 text-sm">{t.types[item.restriction - 1]}</p><p className="mt-2 text-slate-200 text-sm whitespace-pre-line">{item.message}</p>{item.startDate && <p className="mt-2 text-xs text-slate-300">{t.start}: {format(item.startDate)}</p>}{item.endDate && <p className="mt-1 text-xs text-slate-300">{t.end}: {format(item.endDate)}</p>}
          </article>;
        })()}
        {data.records.length > 1 && <div className="flex items-center justify-between gap-3 mt-3">
          <button type="button" onClick={() => moveSlide(-1)} aria-label={lang === 'kk' ? 'Алдыңғы хабарлама' : lang === 'ru' ? 'Предыдущее сообщение' : 'Previous notice'} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-100 hover:bg-white/10"><ChevronLeft size={18}/>{lang === 'kk' ? 'Алдыңғы' : lang === 'ru' ? 'Назад' : 'Previous'}</button>
          <span className="text-sm text-slate-300" aria-label={lang === 'kk' ? 'Хабарлама нөмірі' : lang === 'ru' ? 'Номер сообщения' : 'Notice number'}>{activeIndex + 1} / {data.records.length}</span>
          <button type="button" onClick={() => moveSlide(1)} aria-label={lang === 'kk' ? 'Келесі хабарлама' : lang === 'ru' ? 'Следующее сообщение' : 'Next notice'} className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-100 hover:bg-white/10">{lang === 'kk' ? 'Келесі' : lang === 'ru' ? 'Далее' : 'Next'}<ChevronRight size={18}/></button>
        </div>}
      </div>}
    </>}</div>
    {(error || (data && data.records.length === 0)) && <div className="mt-4 rounded-xl border border-sky-500/30 bg-sky-950/30 p-4">
      <h3 className="font-bold">{lang === 'kk' ? 'Жолда көмек керек пе?' : lang === 'ru' ? 'Нужна помощь на трассе?' : 'Need help on the road?'}</h3>
      <p className="text-sm text-slate-200 mt-2">{lang === 'kk' ? 'Жақын жердегі жылыту пункті мен құтқару бөлімшесін нақтылау үшін 112 диспетчеріне қоңырау шалыңыз.' : lang === 'ru' ? 'Свяжитесь с диспетчером 112: уточните ближайший действующий пункт обогрева и подразделение спасателей.' : 'Contact the 112 dispatcher for the nearest open warming shelter and emergency responders.'}</p>
      <a href="tel:112" className="inline-flex mt-3 rounded-lg bg-red-700 hover:bg-red-800 px-4 py-2 font-bold text-white">112</a>
      <p className="text-xs text-slate-300 mt-3">{lang === 'kk' ? 'Қарағанды облысы ТЖД: Қарағанды қ., Ерубаев көшесі, 25.' : lang === 'ru' ? 'ДЧС Карагандинской области: г. Караганда, ул. Ерубаева, 25.' : 'Karaganda Region emergency department: 25 Yerubayev Street, Karaganda.'} <a href="https://www.gov.kz/org/emer-karaganda?lang=ru" target="_blank" rel="noopener noreferrer" className="text-sky-300 underline">{lang === 'kk' ? 'Ресми байланыс' : lang === 'ru' ? 'Официальные контакты' : 'Official contacts'}</a></p>
    </div>}
    <a href="https://ru.qaj.kz/s/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-sky-300 underline underline-offset-4 mt-4">{t.link} <ExternalLink size={16}/></a>
  </section>;
}
