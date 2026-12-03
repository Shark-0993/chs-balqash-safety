import { useEffect, useState } from 'react';
import { CloudSun, RefreshCw, Wind, Thermometer } from 'lucide-react';
import { fetchWeather, WEATHER_PROFILES, type WeatherSnapshot, weatherCodeLabels } from '../services/weather';
type Lang = 'ru' | 'kk' | 'en';
type Region = 'balkhash' | 'torangalyk' | 'chubar_tyubek' | 'priozersk';
const copy = {
  ru: { heading: 'Погода на озере', sub: 'Проверьте условия перед выходом', region: 'Район прогноза', air: 'Воздух', wind: 'Ветер', gusts: 'Порывы', unknown: 'Нет данных', loading: 'Обновляем данные…', updated: 'Получено', refresh: 'Обновить погоду', note: 'Данные Open-Meteo не определяют прочность льда и не заменяют предупреждения местных служб.', regions: ['Балхаш', 'Торангалык', 'Чубар-Тюбек', 'Приозерск'] },
  kk: { heading: 'Көлдегі ауа райы', sub: 'Жолға шығар алдында жағдайды тексеріңіз', region: 'Болжам аймағы', air: 'Ауа', wind: 'Жел', gusts: 'Екпін', unknown: 'Деректер жоқ', loading: 'Деректер жаңартылуда…', updated: 'Алынды', refresh: 'Ауа райын жаңарту', note: 'Open-Meteo деректері мұз беріктігін анықтамайды және жергілікті қызметтердің ескертулерін алмастырмайды.', regions: ['Балқаш', 'Торанғалық', 'Шұбар-Түбек', 'Приозерск'] },
  en: { heading: 'Lake weather', sub: 'Check conditions before setting out', region: 'Forecast area', air: 'Air', wind: 'Wind', gusts: 'Gusts', unknown: 'No data', loading: 'Updating…', updated: 'Retrieved', refresh: 'Refresh weather', note: 'Open-Meteo data cannot determine ice strength or replace local warnings.', regions: ['Balkhash', 'Torangalyk', 'Chubar-Tyubek', 'Priozersk'] },
};
const regions: Region[] = ['balkhash', 'torangalyk', 'chubar_tyubek', 'priozersk'];
export function LocalWeather({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const [region, setRegion] = useState<Region>('balkhash');
  const [snapshot, setSnapshot] = useState<WeatherSnapshot | null>(null);
  const [updated, setUpdated] = useState<Date | null>(null);
  const [revision, setRevision] = useState(0);
  const [cached, setCached] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setSnapshot(null); setUpdated(null); setCached(false); setLoading(true);
    const load = async () => { try { const profile = WEATHER_PROFILES[region]; const data = await fetchWeather(profile.lat, profile.lng); const now = new Date(); try { localStorage.setItem(`weather_cache_${region}`, JSON.stringify({ data, savedAt: now.toISOString() })); } catch {} if (active) { setSnapshot(data); setUpdated(now); setCached(false); } } catch { if (active) { try { const stored = JSON.parse(localStorage.getItem(`weather_cache_${region}`) || 'null'); if (!stored || !stored.data || !stored.savedAt || Number.isNaN(Date.parse(stored.savedAt)) || !['temperatureAir','windSpeed','windGusts'].every(k => stored.data[k] === null || typeof stored.data[k] === 'number' && Number.isFinite(stored.data[k]))) throw new Error('Invalid cache'); setSnapshot(stored.data); setUpdated(new Date(stored.savedAt)); setCached(true); } catch { setSnapshot(null); setUpdated(null); setCached(false); } } } finally { if (active) setLoading(false); } };
    load(); const interval = setInterval(load, 600000);
    return () => { active = false; clearInterval(interval); };
  }, [region, revision]);
  const format = (v: number | null | undefined, unit: string) => v == null ? '—' : `${v} ${unit}`;
  return <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 sm:p-8">
    <div className="flex flex-wrap gap-4 justify-between items-start"><div><p className="text-xs uppercase tracking-[.2em] font-bold text-sky-300">OPEN-METEO / ПРОГНОЗ</p><h2 className="text-2xl font-bold mt-2">{t.heading}</h2><p className="text-sm text-slate-400 mt-1">{t.sub}</p></div><div className="flex gap-2"><label htmlFor="weather-region" className="sr-only">{t.region}</label><select id="weather-region" value={region} onChange={e => setRegion(e.target.value as Region)} className="bg-slate-950 border border-white/15 rounded-xl px-3 py-2 text-sm text-slate-100">{regions.map((r, i) => <option value={r} key={r}>{t.regions[i]}</option>)}</select><button type="button" onClick={() => setRevision(n => n + 1)} aria-label={t.refresh} title={t.refresh} className="p-2.5 bg-slate-950 rounded-xl border border-white/15 text-sky-300"><RefreshCw size={17}/></button></div></div>
    <div className="grid grid-cols-3 gap-2 sm:gap-4 mt-6"><div className="bg-slate-950/65 rounded-2xl p-3 sm:p-4"><Thermometer className="w-5 h-5 text-orange-300"/><div className="text-xs text-slate-400 mt-3">{t.air}</div><div className="font-bold sm:text-xl mt-1">{format(snapshot?.temperatureAir, '°C')}</div></div><div className="bg-slate-950/65 rounded-2xl p-3 sm:p-4"><Wind className="w-5 h-5 text-sky-300"/><div className="text-xs text-slate-400 mt-3">{t.wind}</div><div className="font-bold sm:text-xl mt-1">{format(snapshot?.windSpeed, 'm/s')}</div></div><div className="bg-slate-950/65 rounded-2xl p-3 sm:p-4"><CloudSun className="w-5 h-5 text-amber-300"/><div className="text-xs text-slate-400 mt-3">{t.gusts}</div><div className="font-bold sm:text-xl mt-1">{format(snapshot?.windGusts, 'm/s')}</div></div></div>
    <div aria-live="polite" className="text-sm text-slate-300 mt-4">{loading ? t.loading : !snapshot ? t.unknown : <>{cached && <span className="text-amber-300 font-semibold">{lang === 'kk' ? 'Сақталған деректер, ескірген болуы мүмкін · ' : lang === 'ru' ? 'Сохранённые данные, могут быть устаревшими · ' : 'Cached data may be outdated · '}</span>}{snapshot.weatherCode != null && weatherCodeLabels[snapshot.weatherCode] ? `${weatherCodeLabels[snapshot.weatherCode][lang]} · ` : ''}{t.updated}: {updated && new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Almaty', dateStyle: 'short', timeStyle: 'short' }).format(updated)}</>}</div><p className="text-xs text-slate-400 mt-2 leading-relaxed">{t.note}</p>
  </section>;
}
