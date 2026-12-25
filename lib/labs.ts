/**
 * Bilans sanguins : une « photo » datée, saisie à la main (ou lue plus tard dans le PDF du labo).
 * Chaque résultat garde les bornes du laboratoire telles qu'elles figurent sur le compte rendu.
 */
export interface LabResult { v: number; lo?: number | null; hi?: number | null }
export interface LabPanel { date: string; lab?: string; r: Record<string, LabResult> }

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9]{2,12}$/;
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100000;
const bound = (v: unknown) => v === undefined || v === null || num(v);

/** Valide un bilan envoyé par l'app ; renvoie le bilan nettoyé ou une erreur lisible. */
export function cleanPanel(p: any, today: string): { ok: true; value: LabPanel } | { ok: false; error: string } {
  if (!p || typeof p !== 'object') return { ok: false, error: 'Bilan invalide.' };
  if (typeof p.date !== 'string' || !DAY.test(p.date) || p.date > today) return { ok: false, error: 'Date invalide.' };
  if (p.lab !== undefined && (typeof p.lab !== 'string' || p.lab.length > 60)) return { ok: false, error: 'Nom du laboratoire invalide.' };
  if (!p.r || typeof p.r !== 'object' || Array.isArray(p.r)) return { ok: false, error: 'Résultats invalides.' };
  const entries = Object.entries(p.r as Record<string, any>);
  if (!entries.length) return { ok: false, error: 'Aucun résultat saisi.' };
  if (entries.length > 80) return { ok: false, error: 'Trop de résultats.' };
  const r: Record<string, LabResult> = {};
  for (const [id, x] of entries) {
    if (!ID.test(id)) return { ok: false, error: `Analyse ${id} inconnue.` };
    if (!x || !num(x.v) || !bound(x.lo) || !bound(x.hi)) return { ok: false, error: `Valeur ${id} invalide.` };
    if (x.lo != null && x.hi != null && x.lo > x.hi) return { ok: false, error: `Bornes ${id} inversées.` };
    r[id] = { v: x.v, ...(x.lo != null ? { lo: x.lo } : {}), ...(x.hi != null ? { hi: x.hi } : {}) };
  }
  return { ok: true, value: { date: p.date, ...(p.lab ? { lab: p.lab.trim() } : {}), r } };
}

/** Ajoute ou remplace le bilan de cette date ; 20 bilans gardés au plus, du plus ancien au plus récent. */
export const upsertPanel = (all: LabPanel[], p: LabPanel) =>
  [...all.filter((x) => x.date !== p.date), p].sort((a, b) => a.date.localeCompare(b.date)).slice(-20);

/** Dans les bornes, en dessous ou au-dessus (bornes incluses). */
export const flag = (x: LabResult): 'ok' | 'low' | 'high' =>
  x.lo != null && x.v < x.lo ? 'low' : x.hi != null && x.v > x.hi ? 'high' : 'ok';
