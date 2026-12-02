export type Season = 'summer' | 'winter' | 'fishing';

// Lake Balkhash uses Kazakhstan's UTC+5 time, regardless of visitor location.
export function getSeason(date = new Date()): Season {
  const local = new Date(date.getTime() + 5 * 60 * 60 * 1000);
  const month = local.getUTCMonth() + 1;
  const day = local.getUTCDate();
  if (month === 7 || month === 8) return 'summer';
  if (month === 12 || month <= 2 || (month === 3 && day === 1)) return 'winter';
  return 'fishing';
}
