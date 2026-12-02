import { useEffect, useState } from 'react';
import { AlertTriangle, Anchor, ArrowRight, CloudSun, LifeBuoy, Phone, ShieldCheck, Snowflake, Thermometer, Wind } from 'lucide-react';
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
  rules: { ru: 'Правила безопасности', kk: 'Қауіпсіздік ережелері', en: 'Safety guidance' },
  winterRule1: { ru: 'Не выходите на тонкий, рыхлый, заснеженный или тающий лёд. Устья рек, течения и трещины особенно опасны.', kk: 'Жұқа, борпылдақ, қар басқан немесе еріп жатқан мұзға шықпаңыз. Өзен сағалары, ағыстар мен жарықтар ерекше қауіпті.', en: 'Stay off thin, brittle, snow-covered or melting ice. River mouths, currents and cracks are especially hazardous.' },
  winterRule2: { ru: 'Не выходите на лёд в одиночку или ночью; сообщите близким маршрут и время возвращения. Держитесь друг от друга на расстоянии.', kk: 'Мұзға жалғыз немесе түнде шықпаңыз; жақындарыңызға бағыт пен қайту уақытын айтыңыз. Бір-біріңізден арақашықтық сақтаңыз.', en: 'Do not go onto ice alone or at night; tell someone your route and return time. Keep your distance from others.' },
  winterRule3: { ru: 'Не выезжайте на лёд на автомобиле. Берите заряженный телефон, верёвку и средства самоспасения; держите детей под постоянным присмотром.', kk: 'Мұзға көлікпен шықпаңыз. Зарядталған телефон, арқан және өзіңізді құтқару құралдарын алыңыз; балаларды үнемі бақылаңыз.', en: 'Do not drive onto ice. Carry a charged phone, rope and self-rescue equipment; supervise children constantly.' },
  fishingRule1: { ru: 'Перед выездом проверяйте прогноз, ветер и штормовые предупреждения. При ухудшении погоды возвращайтесь на берег.', kk: 'Шығар алдында ауа райын, желді және дауылды ескертулерді тексеріңіз. Ауа райы нашарласа, жағаға оралыңыз.', en: 'Check the forecast, wind and storm warnings before leaving. Return to shore if conditions worsen.' },
  fishingRule2: { ru: 'На лодке наденьте спасательный жилет, не перегружайте судно и не выходите в воду после употребления алкоголя.', kk: 'Қайықта құтқару жилетін киіңіз, оны шамадан тыс жүктемеңіз және алкоголь ішкеннен кейін суға шықпаңыз.', en: 'Wear a life jacket in a boat, do not overload it, and never go on the water after drinking alcohol.' },
  fishingRule3: { ru: 'Сообщите близким маршрут и время возвращения, возьмите заряженный телефон. Держитесь подальше от кромки льда и промоин.', kk: 'Жақындарыңызға бағыт пен қайту уақытын айтыңыз, зарядталған телефон алыңыз. Мұз жиегі мен ойықтардан аулақ болыңыз.', en: 'Tell someone your route and return time and carry a charged phone. Stay away from ice edges and open holes.' },
  notice: { ru: 'Состояние льда неизвестно', kk: 'Мұздың күйі белгісіз', en: 'Ice conditions unknown' },
  noticeText: { ru: 'Погода и календарь не подтверждают прочность льда. Уточняйте ограничения и обстановку у местных служб; при таянии держитесь подальше от льда.', kk: 'Ауа райы мен күнтізбе мұздың беріктігін растамайды. Шектеулер мен жағдайды жергілікті қызметтерден нақтылаңыз; мұз ерігенде оған жақындамаңыз.', en: 'Neither weather nor the calendar confirms ice strength. Check restrictions with local authorities; stay away from melting ice.' },
  rescue: { ru: 'Если человек провалился под лёд', kk: 'Адам мұз астына түссе', en: 'If someone falls through ice' },
  rescueText: { ru: 'Немедленно звоните 112. Не бегите к полынье и не подвергайте себя опасности: с берега подайте верёвку, шест или другой длинный предмет, если это безопасно. После извлечения укройте от ветра, замените мокрую одежду сухой и ждите спасателей. Не растирайте и не нагревайте резко пострадавшего.', kk: 'Дереу 112-ге қоңырау шалыңыз. Ойыққа жүгірмеңіз және өзіңізді қауіпке тікпеңіз: қауіпсіз болса, жағадан арқан, сырық немесе ұзын зат ұсыныңыз. Құтқарылған адамды желден қорғаштап, дымқыл киімін құрғақ киімге ауыстырыңыз және құтқарушыларды күтіңіз. Денесін ысқыламаңыз және күрт жылытпаңыз.', en: 'Call 112 immediately. Do not run onto the ice or put yourself in danger: if safe, reach from shore with a rope, pole or other long object. Once rescued, shelter the person from wind, replace wet clothes with dry ones and await responders. Do not rub or rapidly heat them.' },
  weather: { ru: 'Погода в Балхаше', kk: 'Балқаштағы ауа райы', en: 'Weather in Balkhash' },
  air: { ru: 'Температура воздуха', kk: 'Ауа температурасы', en: 'Air temperature' },
  wind: { ru: 'Ветер', kk: 'Жел', en: 'Wind' },
  noData: { ru: 'Нет данных', kk: 'Деректер жоқ', en: 'No data' },
  updated: { ru: 'Получено', kk: 'Алынды', en: 'Retrieved' },
  weatherNote: { ru: 'Open-Meteo · Не является оценкой безопасности льда', kk: 'Open-Meteo · Мұз қауіпсіздігінің бағасы емес', en: 'Open-Meteo · Not an assessment of ice safety' },
  schedule: { ru: 'Режим переключается автоматически по времени Казахстана: зима — 1 декабря–1 марта, рыбалка — 2 марта–30 июня и 1 сентября–30 ноября, купание — 1 июля–31 августа.', kk: 'Режим Қазақстан уақытымен автоматты ауысады: қыс — 1 желтоқсан–1 наурыз, балық аулау — 2 наурыз–30 маусым және 1 қыркүйек–30 қараша, шомылу — 1 шілде–31 тамыз.', en: 'Mode changes automatically in Kazakhstan time: winter Dec 1–Mar 1, fishing Mar 2–Jun 30 and Sep 1–Nov 30, swimming Jul 1–Aug 31.' },
  reportNote: { ru: 'В экстренном случае сначала звоните 112. Форма только открывает WhatsApp и не подтверждает доставку сообщения.', kk: 'Төтенше жағдайда алдымен 112-ге қоңырау шалыңыз. Форма тек WhatsApp ашады және хабарламаның жеткізілуін растамайды.', en: 'In an emergency call 112 first. The form only opens WhatsApp and does not confirm delivery.' },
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
  const rules = winter ? ['winterRule1', 'winterRule2', 'winterRule3'] : ['fishingRule1', 'fishingRule2', 'fishingRule3'];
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
        <section className="rounded-2xl border border-amber-400/30 bg-amber-950/25 p-5 sm:p-6"><h2 className="flex gap-2 items-center font-bold text-amber-300"><AlertTriangle size={20}/>{text('notice')}</h2><p className="text-sm text-slate-300 mt-2 leading-relaxed">{text('noticeText')}</p></section>
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6"><h2 className="text-xl font-bold flex items-center gap-2"><ShieldCheck className="text-sky-400"/>{text('rules')}</h2><ol className="mt-5 space-y-4">{rules.map((rule, i) => <li key={rule} className="flex gap-4 text-slate-300 text-sm leading-relaxed"><span className="shrink-0 rounded-lg w-8 h-8 flex items-center justify-center bg-sky-500/10 text-sky-300 font-bold">0{i+1}</span><span>{text(rule)}</span></li>)}</ol></section>
        <section className="rounded-2xl border border-red-400/20 bg-slate-900/70 p-6"><h2 className="text-xl font-bold flex items-center gap-2"><LifeBuoy className="text-red-400"/>{text('rescue')}</h2><p className="text-slate-300 text-sm leading-relaxed mt-4">{text('rescueText')}</p><a href="tel:112" className="inline-flex items-center gap-1 text-red-300 font-bold text-sm mt-4">112 <ArrowRight size={16}/></a></section>
      </div><aside className="space-y-5"><section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6"><h2 className="font-bold flex gap-2 items-center"><CloudSun className="text-sky-400"/>{text('weather')}</h2><div className="grid grid-cols-2 gap-3 mt-5"><div className="bg-slate-950/70 rounded-xl p-3"><Thermometer className="text-orange-400 w-5 h-5"/><div className="text-xs text-slate-400 mt-2">{text('air')}</div><div className="font-bold mt-1">{weather?.temperatureAir != null ? `${weather.temperatureAir} °C` : text('noData')}</div></div><div className="bg-slate-950/70 rounded-xl p-3"><Wind className="text-sky-400 w-5 h-5"/><div className="text-xs text-slate-400 mt-2">{text('wind')}</div><div className="font-bold mt-1">{weather?.windSpeed != null ? `${weather.windSpeed} m/s` : text('noData')}</div></div></div><p className="text-xs text-slate-400 mt-4">{text('weatherNote')}{updated ? ` · ${text('updated')}: ${new Intl.DateTimeFormat(lang, { timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit' }).format(updated)}` : ''}</p></section><section className="rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-slate-400 text-sm leading-relaxed">{text('schedule')}</section></aside></div>
      <section className="mt-6"><p className="mb-3 text-sm text-amber-300">{text('reportNote')}</p><ReportForm lang={lang} offSeason onReportSubmitted={() => {}} /></section>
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
