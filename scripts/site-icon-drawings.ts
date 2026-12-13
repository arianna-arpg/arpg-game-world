// Loaded once, alongside collection/database data. No game registries or images.
import { composeSkillIcon, ICON_SUBJECTS, type IconRecipe } from '../src/render/skillIconArt';
import { drawingSvg } from '../src/render/skillIconSvg';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { equipmentStamp } from '../src/render/equipmentArt';

const cache = new Map<string, string>();

/** Color comes from the tile, so a single cached drawing works across themes. */
export function drawing(kind: string, id: string): string | undefined {
  if (kind === 'unique') {
    if (id === 'relic') return drawingSvg({ source: 'relic', layers: ICON_SUBJECTS.relic }, 'currentColor', 24);
    return equipmentStamp(id);
  }
  const recipes: Readonly<Record<string, IconRecipe>> | undefined =
    kind === 'skill' ? SKILL_ICON_CATALOG : kind === 'support' ? SUPPORT_ICON_CATALOG : undefined;
  if (!recipes || !Object.hasOwn(recipes, id)) return;
  const key = kind + ':' + id;
  let svg = cache.get(key);
  if (!svg) {
    const icon = composeSkillIcon(id, recipes[id], kind === 'skill' ? 'skills' : 'supports');
    svg = drawingSvg(icon, 'currentColor', 24);
    if (cache.size >= 128) cache.delete(cache.keys().next().value!);
    cache.set(key, svg);
  }
  return svg;
}
