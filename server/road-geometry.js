// GeoServer returns WGS84 GeoJSON coordinates as [longitude, latitude].
export function parseRoadFeatures(data) {
  if (!data || data.type !== 'FeatureCollection' || !Array.isArray(data.features) || data.features.length > 1000) throw new Error('Unexpected road geometry response');
  const records = [];
  let missingGeometry = 0;
  for (const feature of data.features) {
    const p = feature?.properties;
    if (!p || ![1, 2, 3, 4].includes(p.closed)) continue;
    const g = feature.geometry;
    const lines = g?.type === 'MultiLineString' ? g.coordinates : g?.type === 'LineString' ? [g.coordinates] : null;
    const valid = Array.isArray(lines) && lines.length > 0 && lines.every(line => Array.isArray(line) && line.length >= 2 && line.every(point => Array.isArray(point) && point.length >= 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]) && point[0] >= -180 && point[0] <= 180 && point[1] >= -90 && point[1] <= 90));
    if (!valid) missingGeometry++;
    const str = (value, length) => typeof value === 'string' ? value.slice(0, length) : '';
    records.push({ id: String(p.row_id ?? feature.id ?? '').slice(0, 100), name: str(p.name_ru || p.name_kz, 300), message: str(p.message_ru || p.message_kz, 3000), restriction: p.closed, startDate: str(p.start_date, 50) || null, endDate: str(p.end_date, 50) || null, geometry: valid ? { type: 'MultiLineString', coordinates: lines } : null });
  }
  return { records, missingGeometry, limitReached: typeof data.numberMatched === 'number' ? data.numberMatched > data.features.length : data.features.length >= 1000 };
}
