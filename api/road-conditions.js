import { selectRestrictions } from '../server/qaj-utils.js';

const URL = 'https://geoportal.kaztoll.kz/adm-layers/features/attrtable';
const BODY = { attributes: [], criteria: '', criteriaParam: [], layerId: 447, layerName: 'worklyrs.closed_roads_weather', limit: 1000, offset: 0, orderByColumn: 'end_date' };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });
  try {
    const response = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(BODY), redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Source error');
    const raw = await response.text();
    if (raw.length > 6 * 1024 * 1024) throw new Error('Response too large');
    const parsed = JSON.parse(raw);
    const records = selectRestrictions(parsed);
    return res.status(200).json({ records, fetchedAt: new Date().toISOString(), limitReached: parsed.features.length >= BODY.limit });
  } catch (error) {
    console.error('QazAvtoJol road feed unavailable:', error instanceof Error ? error.message : 'unknown error');
    return res.status(502).json({ error: 'source_unavailable' });
  }
}
