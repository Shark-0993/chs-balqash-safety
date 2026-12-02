import React, { useEffect, useRef, useState } from 'react';
import { AlertOctagon, Send, MapPin, LocateFixed, ExternalLink } from 'lucide-react';
import { RegionKey, translations } from '../data/db';

interface ReportFormProps {
  lang: 'kk' | 'ru' | 'en';
  offSeason?: boolean;
}

const REGION_CENTERS: Record<RegionKey, { lat: number; lng: number; zoom: number }> = {
  balkhash: { lat: 46.810, lng: 74.995, zoom: 13 },
  torangalyk: { lat: 46.766, lng: 74.835, zoom: 14 },
  chubar_tyubek: { lat: 46.775, lng: 74.710, zoom: 14 },
  priozersk: { lat: 46.027, lng: 73.718, zoom: 13 }
};

declare global {
  interface Window { L: any }
}

const WHATSAPP_NUMBER = '77053268698'; // +7 705 326 8698

export const ReportForm: React.FC<ReportFormProps> = ({ lang, offSeason = false }) => {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [region, setRegion] = useState<RegionKey>('balkhash');
  const [draft, setDraft] = useState<{ text: string; url: string } | null>(null);
  const [coordError, setCoordError] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'locating' | 'found' | 'error'>('idle');

  const t = translations[lang];

  // Mini map picker
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  const setCoords = (nLat: number, nLng: number, pan=true) => {
    setLat(Number(nLat.toFixed(6)));
    setLng(Number(nLng.toFixed(6)));
    const L = window.L;
    if (!L || !mapRef.current) return;
    if (!markerRef.current) {
      markerRef.current = L.marker([nLat, nLng], { draggable: true }).addTo(mapRef.current);
      markerRef.current.on('dragend', () => {
        const p = markerRef.current.getLatLng();
        setCoords(p.lat, p.lng, false);
      });
    } else {
      markerRef.current.setLatLng([nLat, nLng]);
    }
    if (pan) mapRef.current.flyTo([nLat, nLng], Math.max(mapRef.current.getZoom(), 14), { duration: 0.6 });
  };

  // Init mini leaflet map
  useEffect(() => {
    if (!mapElRef.current || mapRef.current || !window.L) return;
    const L = window.L;
    const rc = REGION_CENTERS[region];
    const map = L.map(mapElRef.current, {
      center: [rc.lat, rc.lng],
      zoom: rc.zoom,
      zoomControl: true,
      attributionControl: false
    });
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19
    }).addTo(map);
    map.on('click', (e: any) => setCoords(e.latlng.lat, e.latlng.lng));
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; markerRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When region changes, recenter map
  useEffect(() => {
    if (!mapRef.current) return;
    const rc = REGION_CENTERS[region];
    mapRef.current.flyTo([rc.lat, rc.lng], rc.zoom, { duration: 0.9 });
  }, [region]);

  const useMyLocation = () => {
    if (!navigator.geolocation) { setGeoStatus('error'); return; }
    setGeoStatus('locating');
    navigator.geolocation.getCurrentPosition((pos) => {
      setGeoStatus('found');
      setCoords(pos.coords.latitude, pos.coords.longitude, true);
    }, () => setGeoStatus('error'), { enableHighAccuracy: true, timeout: 10000 });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim() || !message.trim()) return;

    // Never invent coordinates for an incident report.
    const finalLat = lat !== null && lng !== null ? lat : null;
    const finalLng = lat !== null && lng !== null ? lng : null;

    if ((lat === null) !== (lng === null) || (lat !== null && (lat < -90 || lat > 90)) || (lng !== null && (lng < -180 || lng > 180))) {
      setCoordError(true);
      return;
    }
    setCoordError(false);

    // --- Build WhatsApp message ---
    const regionLabel =
      lang === 'kk' ? ( { balkhash: 'Балқаш қ.', torangalyk: 'Торанғалық', chubar_tyubek: 'Шұбар-Түбек', priozersk: 'Приозерск' }[region] )
      : lang === 'ru' ? ( { balkhash: 'г. Балхаш', torangalyk: 'пос. Торангалык', chubar_tyubek: 'пос. Чубар-Тюбек', priozersk: 'г. Приозерск' }[region] )
      : ( { balkhash: 'Balkhash', torangalyk: 'Torangalyk', chubar_tyubek: 'Chubar-Tyubek', priozersk: 'Priozersk' }[region] );

    const lines = [
      lang === 'kk' ? '🚨 БАЛҚАШ ҚАУІПСІЗДІГІ – ХАБАРЛАМА' :
      lang === 'ru' ? '🚨 BALKHASH SAFETY – ИНЦИДЕНТ' :
      '🚨 BALKHASH SAFETY – INCIDENT REPORT',
      '',
      `${lang === 'kk' ? 'Аты' : lang === 'ru' ? 'Имя' : 'Name'}: ${name || (lang==='kk'?'Аноним': lang==='ru'?'Аноним':'Anonymous')}`,
      `${lang === 'kk' ? 'Аймақ' : lang === 'ru' ? 'Регион' : 'Region'}: ${regionLabel}`,
      `${lang === 'kk' ? 'Нысан' : lang === 'ru' ? 'Объект' : 'Location'}: ${location}`,
      finalLat !== null && finalLng !== null
        ? `Coords: ${finalLat.toFixed(6)}, ${finalLng.toFixed(6)}`
        : null,
      finalLat !== null && finalLng !== null
        ? `https://maps.google.com/?q=${finalLat},${finalLng}`
        : null,
      '',
      (lang === 'kk' ? 'Сипаттама:' : lang === 'ru' ? 'Описание:' : 'Description:'),
      message
    ].filter(Boolean).join('\n');

    setDraft({ text: lines, url: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines)}` });
  };

  return (
    <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/10 rounded-full blur-2xl pointer-events-none"></div>

      <div className="flex items-center gap-3 mb-4 border-b border-white/5 pb-4">
        <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-xl">
          <AlertOctagon className="w-5 h-5 text-red-500" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-white leading-tight">
            {t.reportTitle}
          </h3>
          <p className="text-xs text-slate-400">
            {offSeason ? (lang === 'kk' ? 'Мұздағы немесе көлдегі қауіпті жағдай туралы хабарлаңыз.' : lang === 'ru' ? 'Сообщите об опасной ситуации на льду или озере.' : 'Report a hazard on the ice or lake.') : t.reportDesc}
          </p>
        </div>
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] font-bold px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors"
        >
          WhatsApp
        </a>
      </div>

      {draft ? (
        <div className="space-y-4" aria-live="polite">
          <h4 className="font-bold text-white">{lang === 'kk' ? 'Хабарламаны тексеріңіз' : lang === 'ru' ? 'Проверьте сообщение' : 'Review your message'}</h4>
          <pre className="whitespace-pre-wrap break-words text-sm text-slate-200 bg-slate-950 rounded-xl p-4">{draft.text}</pre>
          <p className="text-sm text-slate-300">{lang === 'kk' ? 'WhatsApp-та жіберуді өзіңіз растаңыз. Жеткізілгені расталмайды.' : lang === 'ru' ? 'В WhatsApp необходимо самостоятельно нажать «Отправить». Доставка и обработка не подтверждаются.' : 'You must send the message in WhatsApp. Delivery and handling are not confirmed.'}</p>
          <div className="flex flex-wrap gap-4">
            <a href={draft.url} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline font-bold">WhatsApp <ExternalLink className="inline w-4 h-4" /></a>
            <button type="button" onClick={() => setDraft(null)} className="text-sky-300 underline">{lang === 'kk' ? 'Өзгерту' : lang === 'ru' ? 'Изменить' : 'Edit'}</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-name" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                {t.reportName}
              </label>
              <input
                id="report-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'kk' ? 'Атыңыз' : lang === 'ru' ? 'Иван' : 'Your name'}
                className="w-full px-3 py-2.5 bg-slate-950 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-region" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                {lang === 'kk' ? 'Аймақ' : lang === 'ru' ? 'Регион' : 'Region'}
              </label>
              <select
                id="report-region"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionKey)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-orange-500 transition-colors"
              >
                <option value="balkhash">{t.navRegions.balkhash}</option>
                <option value="torangalyk">{t.navRegions.torangalyk}</option>
                <option value="chubar_tyubek">{t.navRegions.chubar_tyubek}</option>
                <option value="priozersk">{t.navRegions.priozersk}</option>
              </select>
            </div>
          </div>

          {/* Location / coordinates picker */}
          <div className="space-y-2">
            <label htmlFor="report-location" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              {offSeason ? (lang === 'kk' ? 'Оқиға орны' : lang === 'ru' ? 'Место происшествия' : 'Incident location') : t.reportLoc} *
            </label>
            <input
              id="report-location"
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={offSeason ? (lang === 'kk' ? 'Оқиға орны' : lang === 'ru' ? 'Опишите место на озере' : 'Describe the location') : (lang === 'kk' ? 'Жағажай немесе демалыс орнының атауы' : lang === 'ru' ? 'Название зоны отдыха или дикого пляжа' : 'Resort or beach name')}
              className="w-full px-3 py-2.5 bg-slate-950 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-colors"
            />

            <div className="bg-slate-950/60 border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] text-slate-400 font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-orange-400" />
                  {lang === 'kk' ? 'Картадан орынды таңдаңыз' : lang === 'ru' ? 'Выберите точку на карте' : 'Pick location on the map'}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={useMyLocation}
                    className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-white/10 rounded-lg text-[11px] font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <LocateFixed className={`w-3.5 h-3.5 ${geoStatus==='locating' ? 'animate-pulse text-emerald-400' : 'text-sky-400'}`} />
                    {lang==='kk' ? 'Менің орным' : lang==='ru' ? 'Где я' : 'My location'}
                  </button>
                  {lat !== null && lng !== null && (
                    <button
                      type="button"
                      onClick={() => { setLat(null); setLng(null); if (markerRef.current && mapRef.current) { mapRef.current.removeLayer(markerRef.current); markerRef.current = null; } }}
                      className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-white/10 rounded-lg text-[11px] font-semibold text-slate-400 cursor-pointer"
                    >
                      {lang==='kk' ? 'Тазалау' : lang==='ru' ? 'Сбросить' : 'Clear'}
                    </button>
                  )}
                </div>
              </div>

              <div ref={mapElRef} className="h-[200px] rounded-lg overflow-hidden border border-white/10 bg-slate-950" />

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="bg-slate-950 border border-white/10 rounded-lg px-3 py-2">
                  <label htmlFor="report-lat" className="block text-xs uppercase tracking-widest text-slate-400">Lat</label>
                  <input
                    id="report-lat"
                    type="number" step="any" min="-90" max="90"
                    value={lat ?? ''}
                    onChange={e => {
                      const v = parseFloat(e.target.value);
                      setLat(Number.isFinite(v) ? v : null); if (markerRef.current && mapRef.current) { mapRef.current.removeLayer(markerRef.current); markerRef.current = null; }
                    }}
                    placeholder="46.8…"
                    className="bg-transparent outline-none w-full text-white font-mono"
                  />
                </div>
                <div className="bg-slate-950 border border-white/10 rounded-lg px-3 py-2">
                  <label htmlFor="report-lng" className="block text-xs uppercase tracking-widest text-slate-400">Lng</label>
                  <input
                    id="report-lng"
                    type="number" step="any" min="-180" max="180"
                    value={lng ?? ''}
                    onChange={e => {
                      const v = parseFloat(e.target.value);
                      setLng(Number.isFinite(v) ? v : null); if (markerRef.current && mapRef.current) { mapRef.current.removeLayer(markerRef.current); markerRef.current = null; }
                    }}
                    placeholder="74.9…"
                    className="bg-transparent outline-none w-full text-white font-mono"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-400">
                {lat !== null && lng !== null 
                  ? <>✓ {lat.toFixed(5)}, {lng.toFixed(5)} — <a className="text-sky-400 hover:text-sky-300 underline" href={`https://maps.google.com/?q=${lat},${lng}`} target="_blank" rel="noopener noreferrer">{lang==='kk'?'Картада ашу':lang==='ru'?'Открыть в Google Maps':'Open in Google Maps'}</a></>
                  : (lang==='kk' ? 'Маркер қою үшін картаны басыңыз немесе "Менің орным" түймесін пайдаланыңыз.' : lang==='ru' ? 'Нажмите по карте, чтобы поставить маркер, либо используйте «Где я».' : 'Click on the map to drop a pin, or use “My location”.')
                }
              </p>
            </div>
          </div>

          {/* Hazard Details */}
          <div className="space-y-1.5">
            <label htmlFor="report-message" className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              {offSeason ? (lang === 'kk' ? 'Қауіп сипаттамасы' : lang === 'ru' ? 'Описание опасности' : 'Describe the hazard') : t.reportMsg} *
            </label>
            <textarea
              id="report-message"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={lang === 'kk' ? 'Қандай бұзушылықты байқадыңыз?' : lang === 'ru' ? 'Какое нарушение вы обнаружили?' : 'Describe the safety hazard'}
              className="w-full px-3 py-2.5 bg-slate-950 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-colors resize-none"
            />
          </div>

          {coordError && <p role="alert" className="text-amber-300 text-sm">{lang === 'kk' ? 'Екі координатты да енгізіңіз немесе екеуін де бос қалдырыңыз.' : lang === 'ru' ? 'Укажите обе координаты или оставьте оба поля пустыми.' : 'Enter both coordinates or leave both fields empty.'}</p>}
          <button
            type="submit"
            className="w-full py-3 bg-red-700 hover:bg-red-800 text-white rounded-xl font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(239,68,68,0.2)] hover:shadow-[0_0_20px_rgba(239,68,68,0.3)] transition-all cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{lang === 'kk' ? 'Хабарламаны тексеру' : lang === 'ru' ? 'Проверить сообщение' : 'Review message'}</span>
          </button>
          <p className="text-xs text-slate-400 text-center">
            {lang==='kk' ? 'Төтенше жағдайда 112 нөміріне қоңырау шалыңыз. WhatsApp нөмірінің ТЖД-ға тиесілігі расталмаған. Деректер құрылғыда сақталмайды; бұрын сақталған деректерді браузер баптауларында өшіруге болады.' :
             lang==='ru' ? 'При угрозе жизни звоните 112. Принадлежность номера WhatsApp ДЧС не подтверждена. Новые данные на устройстве не сохраняются; ранее сохранённые можно удалить в настройках браузера.' :
             'In an emergency call 112. The WhatsApp number is not verified as belonging to the emergency department. New data is not saved on this device; older data can be removed in browser settings.'}
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-xs">
            <a href="tel:112" className="text-red-300 underline font-bold">112</a>
            <button type="button" onClick={() => { try { localStorage.removeItem('balkhash_user_reports'); } catch { /* Storage may be unavailable. */ } }} className="text-slate-300 underline">{lang === 'kk' ? 'Бұрын сақталған хабарламаларды өшіру' : lang === 'ru' ? 'Удалить ранее сохранённые обращения' : 'Delete previously saved reports'}</button>
          </div>
        </form>
      )}
    </div>
  );
};
