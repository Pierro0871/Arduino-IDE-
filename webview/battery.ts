/* « Autonomie » : how long a battery feeds the project, what draws the most, and the waits that can become a sleep. */
export interface Supply { name: string; mAh: number; volts: number; worn?: number }
export const SUPPLIES: Record<string, Supply> = {
  usb: { name: 'USB', mAh: 0, volts: 5 }, '9v': { name: 'pile 9 V', mAh: 500, volts: 9, worn: 7 }, aa: { name: '4 piles AA', mAh: 2000, volts: 6, worn: 4.2 },
  li: { name: 'batterie 18650', mAh: 2600, volts: 3.7, worn: 3.3 }, lipo: { name: 'petite batterie LiPo', mAh: 1000, volts: 3.7, worn: 3.3 }, bank: { name: 'batterie USB', mAh: 6000, volts: 5 },
};
/** « 12 h 30 », « 5 jours »… */
export function lifeText(mAh: number, mA: number, t: (s: string) => string): string {
  const h = mAh / Math.max(0.05, mA);
  if (h >= 24 * 60) return `${Math.round(h / 730)} ${t('mois')}`;
  if (h >= 48) return `${Math.round(h / 24)} ${t('jours')}`;
  return `${Math.floor(h)} h ${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
}
/** A wait of the main loop: its block, and how long it lasts. */
export interface Wait { id: string; ms: number }
/** The current when these waits become sleeps: the board alone rests, what is plugged in keeps drawing. `pass`: one turn of the loop, in ms. */
export function withSleep(mA: number, awake: number, asleep: number, waits: Wait[], pass: number): number {
  const rest = waits.reduce((a, w) => a + w.ms, 0);
  return rest ? Math.max(asleep, mA - (awake - asleep) * Math.min(1, rest / Math.max(rest, pass))) : mA;
}
