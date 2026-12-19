/** Cosmetic only. Mechanics (charge lanes, links, protective arcs and
 * power) are always drawn, even when the field rank is hidden. */
export const ENEMY_RANK_STYLES = {
  rings: 'Fine rings',
  marks: 'Life bar marks',
  off: 'HUD only',
  crests: 'Crests',
} as const;
export type EnemyRankStyle = keyof typeof ENEMY_RANK_STYLES;
export const DEFAULT_ENEMY_RANK: EnemyRankStyle = 'rings';
export function enemyRankStyle(key?: string): EnemyRankStyle {
  return key && Object.hasOwn(ENEMY_RANK_STYLES,key) ? key as EnemyRankStyle : DEFAULT_ENEMY_RANK;
}
export function nextEnemyRankStyle(key: EnemyRankStyle): EnemyRankStyle {
  const keys=Object.keys(ENEMY_RANK_STYLES) as EnemyRankStyle[];
  return keys[(keys.indexOf(key)+1)%keys.length];
}
