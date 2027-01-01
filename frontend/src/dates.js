const deux = n => String(n).padStart(2, '0');

// Jour et heure du téléphone (toISOString donnerait le jour en temps universel).
export const jourLocal = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
export const heureLocale = d => `${deux(d.getHours())}:${deux(d.getMinutes())}`;

export function versDate(date, heure = '00:00') {
  const d = new Date(`${date}T${heure}:00`);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export const matchsAVenir = (matchs, maintenant = new Date()) =>
  matchs
    .filter(m => m.date >= jourLocal(maintenant))
    .sort((a, b) => `${a.date} ${a.heure}`.localeCompare(`${b.date} ${b.heure}`));
