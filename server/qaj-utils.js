// Only include records explicitly identifying Karaganda Region; a road name alone
// does not prove which part of a cross-regional route is affected.
export function selectRestrictions(data, regionOnly = false) {
  if (!data || !Array.isArray(data.features) || data.features.length > 1000) throw new Error('Unexpected source response');
  const regionPattern = /карагандинск(?:ая|ой|ую|ом|ие|их)\s+(?:област[ьи]|обл\.)|(?:қарағанды|караганды)\s+облыс(?:ы|ының|ында|ына|нан)?|karaganda\s+(?:region|oblast)/iu;
  return data.features.flatMap(feature => {
    const a = feature?.attributes;
    if (!a || typeof a !== 'object' || ![1, 2, 3, 4].includes(a.closed)) return [];
    const fields = ['name_ru', 'name_kz', 'name_en', 'message_ru', 'message_kz', 'message_en', 'region', 'region_ru', 'region_kz', 'oblast', 'oblast_ru'];
    const text = fields.map(k => typeof a[k] === 'string' ? a[k] : '').join(' ');
    if (regionOnly && !regionPattern.test(text)) return [];
    const name = typeof a.name_ru === 'string' ? a.name_ru.slice(0, 300) : '';
    const message = typeof a.message_ru === 'string' ? a.message_ru.slice(0, 3000) : typeof a.message_kz === 'string' ? a.message_kz.slice(0, 3000) : '';
    if (!message) return [];
    const validDate = value => typeof value === 'string' && value.length <= 50 ? value : null;
    return [{ id: String(feature.gid ?? '').slice(0, 40), name, message, restriction: a.closed, startDate: validDate(a.start_date), endDate: validDate(a.end_date) }];
  });
}

export function selectKaraganda(data) { return selectRestrictions(data, true); }
