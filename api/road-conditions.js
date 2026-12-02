import { parseRoadFeatures } from '../server/road-geometry.js';

// The same GeoServer layer used by the QazAvtoJol situation centre.
const URL = 'https://geoportal.kaztoll.kz/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=geoportal%3Aworklyrs.closed_roads_weather&outputFormat=application%2Fjson&srsName=EPSG%3A4326&count=1000&cql_filter=closed%20IN%20%281%2C2%2C3%2C4%29&propertyName=geom%2Cclosed%2Cname_ru%2Cname_kz%2Cmessage_ru%2Cmessage_kz%2Cstart_date%2Cend_date%2Crow_id';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  try {
    const response = await fetch(URL, { headers: { Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Source error');
    const raw = await response.text();
    if (raw.length > 10 * 1024 * 1024) throw new Error('Response too large');
    const data = parseRoadFeatures(JSON.parse(raw));
    return res.status(200).json({ ...data, fetchedAt: new Date().toISOString() });
  } catch (error) {
    console.error('QazAvtoJol road feed unavailable:', error instanceof Error ? error.message : 'unknown error');
    return res.status(502).json({ error: 'source_unavailable' });
  }
}
