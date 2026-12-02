import { useEffect, useState } from 'react';
import { Anchor, CloudSun, ExternalLink, Phone, ShieldCheck, Snowflake, Thermometer, Wind } from 'lucide-react';
import App from './App';
import { ReportForm } from './components/ReportForm';
import { fetchWeather, WEATHER_PROFILES, type WeatherSnapshot } from './services/weather';
import { getSeason, type Season } from './utils/season';

type Lang = 'ru' | 'kk' | 'en';
type Text = Record<Lang, string>;
const copy: Record<string, Text> = {
  brand: { ru: 'Безопасность на Балхаше', kk: 'Балқаштағы қауіпсіздік', en: 'Lake Balkhash Safety' },
  winter: { ru: 'Зимний период', kk: 'Қысқы кезең', en: 'Winter season' },
  fishing: { ru: 'Безопасность рыбаков', kk: 'Балықшылар қауіпсіздігі', en: 'Fishing safety' },
  winterTitle: { ru: 'Безопасность на льду', kk: 'Мұздағы қауіпсіздік', en: 'Ice safety' },
  fishingTitle: { ru: 'Безопасность рыбаков на озере', kk: 'Көлдегі балықшылар қауіпсіздігі', en: 'Fishing safely on the lake' },
  winterDesc: { ru: 'Лёд меняется от участка к участку. Не выходите на него, если его состояние не проверено местными службами.', kk: 'Мұздың күйі әр жерде әртүрлі. Жергілікті қызметтер тексермеген мұзға шықпаңыз.', en: 'Ice conditions vary across the lake. Do not go onto ice unless local authorities have checked its condition.' },
  fishingDesc: { ru: 'Холодная вода, ветер и тонкий лёд опасны даже в ясную погоду. Проверяйте прогноз и предупреждения местных служб.', kk: 'Суық су, жел және жұқа мұз ашық күннің өзінде қауіпті. Ауа райы мен жергілікті қызметтердің ескертулерін тексеріңіз.', en: 'Cold water, wind and thin ice are dangerous even on clear days. Check the forecast and local warnings.' },
  emergency: { ru: 'При угрозе жизни звоните 112', kk: 'Өмірге қауіп төнсе, 112-ге қоңырау шалыңыз', en: 'In an emergency call 112' },
  jolrisk: { ru: 'Обстановка на трассах — JolRisk', kk: 'Жолдардағы жағдай — JolRisk', en: 'Road conditions — JolRisk' },
  jolriskLink: { ru: 'Открыть JolRisk отдельно', kk: 'JolRisk сайтын бөлек ашу', en: 'Open JolRisk separately' },
  weather: { ru: 'Погода в Балхаше', kk: 'Балқаштағы ауа райы', en: 'Weather in Balkhash' },
  air: { ru: 'Температура воздуха', kk: 'Ауа температурасы', en: 'Air temperature' },
  wind: { ru: 'Ветер', kk: 'Жел', en: 'Wind' },
  noData: { ru: 'Нет данных', kk: 'Деректер жоқ', en: 'No data' },
  updated: { ru: 'Получено', kk: 'Алынды', en: 'Retrieved' },
  weatherNote: { ru: 'Open-Meteo · Не является оценкой безопасности льда', kk: 'Open-Meteo · Мұз қауіпсіздігінің бағасы емес', en: 'Open-Meteo · Not an assessment of ice safety' },
};

function OffSeason({ season }: { season: Exclude<Season, 'summer'> }) {
  const [lang, setLang] = useState<Lang>(() => {
    try { const value = localStorage.getItem('balkhash_pref_lang'); return value === 'kk' || value === 'en' ? value : 'ru'; } catch { return 'ru'; }
  });
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [updated, setUpdated] = useState<Date | null>(null);
  const text = (key: string) => copy[key][lang];
  useEffect(() => { document.documentElement.lang = lang; document.title = text('brand'); try { localStorage.setItem('balkhash_pref_lang', lang); } catch { /* optional preference */ } }, [lang]);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try { const data = await fetchWeather(WEATHER_PROFILES.balkhash.lat, WEATHER_PROFILES.balkhash.lng); if (active) { setWeather(data); setUpdated(new Date()); } }
      catch { if (active) { setWeather(null); setUpdated(null); } }
    };
    load(); const timer = setInterval(load, 600000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  const winter = season === 'winter';
  return <div className="min-h-screen bg-slate-950 text-slate-100">
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
        <a href="#top" className="flex items-center gap-3"><span className="bg-sky-500/15 rounded-xl p-2.5"><ShieldCheck className="text-sky-400 w-6 h-6" /></span><span><span className="block text-sky-400 text-[10px] font-bold tracking-[.2em]">LAKE BALKHASH</span><span className="font-bold text-sm sm:text-lg">{text('brand')}</span></span></a>
        <div className="flex items-center gap-2"><label className="sr-only" htmlFor="language">Language</label><select id="language" value={lang} onChange={e => setLang(e.target.value as Lang)} className="bg-slate-900 border border-white/15 rounded-xl px-2 py-2 text-sm"><option value="ru">Русский</option><option value="kk">Қазақша</option><option value="en">English</option></select><a href="tel:112" className="bg-red-700 hover:bg-red-800 text-white rounded-xl px-4 py-2 font-bold flex items-center gap-2"><Phone className="w-4 h-4" />112</a></div>
      </div>
    </header>
    <main id="top" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
      <section className="relative overflow-hidden rounded-3xl mt-6 sm:mt-10 p-7 sm:p-12 border border-sky-400/20 bg-gradient-to-br from-sky-950 via-slate-900 to-slate-950">
        <div aria-hidden="true" className="absolute right-0 top-0 opacity-10 text-sky-200 translate-x-1/4 -translate-y-1/4">{winter ? <Snowflake size={300}/> : <Anchor size={300}/>}</div>
        <div className="relative max-w-2xl"><span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-sky-300 border border-sky-400/30 rounded-full px-3 py-1.5">{winter ? <Snowflake size={14}/> : <Anchor size={14}/>} {text(winter ? 'winter' : 'fishing')}</span>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight mt-5 leading-tight">{text(winter ? 'winterTitle' : 'fishingTitle')}</h1><p className="text-slate-300 text-base sm:text-lg mt-5 leading-relaxed">{text(winter ? 'winterDesc' : 'fishingDesc')}</p>
          <a href="tel:112" className="inline-flex items-center gap-2 bg-red-700 hover:bg-red-800 text-white rounded-xl px-5 py-3 font-bold mt-7"><Phone size={18}/>{text('emergency')}</a>
        </div>
      </section>
      <div className="grid lg:grid-cols-3 gap-5 mt-6"><div className="lg:col-span-2 space-y-5">
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-xl font-bold">{text('jolrisk')}</h2>
            <a href="https://jolrisk.kz/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-sky-300 underline underline-offset-4">{text('jolriskLink')} <ExternalLink size={16}/></a>
          </div>
          <iframe src="https://jolrisk.kz/" title={text('jolrisk')} loading="lazy" className="w-full h-[700px] rounded-xl bg-white border border-white/10" />
        </section>
      </div><aside className="space-y-5"><section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6"><h2 className="font-bold flex gap-2 items-center"><CloudSun className="text-sky-400"/>{text('weather')}</h2><div className="grid grid-cols-2 gap-3 mt-5"><div className="bg-slate-950/70 rounded-xl p-3"><Thermometer className="text-orange-400 w-5 h-5"/><div className="text-xs text-slate-400 mt-2">{text('air')}</div><div className="font-bold mt-1">{weather?.temperatureAir != null ? `${weather.temperatureAir} °C` : text('noData')}</div></div><div className="bg-slate-950/70 rounded-xl p-3"><Wind className="text-sky-400 w-5 h-5"/><div className="text-xs text-slate-400 mt-2">{text('wind')}</div><div className="font-bold mt-1">{weather?.windSpeed != null ? `${weather.windSpeed} m/s` : text('noData')}</div></div></div><p className="text-xs text-slate-400 mt-4">{text('weatherNote')}{updated ? ` · ${text('updated')}: ${new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit' }).format(updated)}` : ''}</p></section></aside></div>
      <section className="mt-6"><ReportForm lang={lang} offSeason onReportSubmitted={() => {}} /></section>
    </main>
  </div>;
}

export default function SeasonalApp() {
  const [season, setSeason] = useState<Season>(() => getSeason());
  useEffect(() => {
    const update = () => setSeason(getSeason());
    const timer = setInterval(update, 60000);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, []);
  return season === 'summer' ? <App /> : <OffSeason season={season} />;
}
