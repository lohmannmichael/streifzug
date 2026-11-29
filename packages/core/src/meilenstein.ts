/** Milestones of a quarter (Michi, 29.11.2026: ring with a small celebration). */
export const MEILENSTEINE = [25, 50, 75, 100] as const;

/** The highest milestone passed when the share grows from `von` to `bis` (percent), or null. */
export function meilenstein(von: number, bis: number): number | null {
  let m: number | null = null;
  for (const s of MEILENSTEINE) if (von < s && bis >= s) m = s;
  return m;
}
