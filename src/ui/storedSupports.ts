import type { ItemInstance } from '../engine/items';
import { bagSkillSupport, skillGemPayloadOf } from '../engine/gemitems';
import { skillIconSvg, supportIconFace } from '../render/skillIcons';
const escape = (s: string): string => s.replace(/[&<>"']/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Bag-owned sockets stay addressable without replacing the active skill. */
export function storedSupportsHtml(items: readonly ItemInstance[], refusal: string | null): string {
  const rows = items.flatMap(item => {
    const payload = skillGemPayloadOf(item);
    if (!payload) return [];
    const buttons = payload.sockets.flatMap((_, index) => {
      const gem = bagSkillSupport(item, index);
      return gem ? ['<button data-unsocket-bag="' + item.uid + ':' + index
        + '" style="font-size:11px;padding:5px 8px;max-width:100%;white-space:normal"'
        + (refusal ? ' aria-disabled="true" title="' + escape(refusal) + '"'
          : ' data-drag="bagSockGem:' + item.uid + ':' + index + '" data-tip="bag-socketed-support" data-item-uid="' + item.uid + '" data-socket="' + index + '"')
        + '>' + skillIconSvg(supportIconFace(gem.def),22) + ' Remove ' + escape(gem.def.name) + ' · L' + gem.level + '</button>'] : [];
    });
    return buttons.length ? ['<div data-stored-skill="' + item.uid + '" style="padding:8px 0;border-top:1px solid #45404d">'
      + '<div data-tip="item" data-item-uid="' + item.uid + '" style="display:inline-block;font-size:12px;color:#dfd2bb;margin-bottom:6px;cursor:var(--cursor-point, pointer)">' + escape(item.name) + ' · ' + escape(payload.rarity)
      + ' · Lv ' + payload.level + '</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + buttons.join('') + '</div></div>'] : [];
  });
  return rows.length ? '<section data-stored-supports style="padding:8px"><h3>Inscriptions in stored arts</h3>'
    + '<p style="font-size:11px;line-height:1.5;color:#b6adbf;margin:5px 0">Return an inscription to your bag, then inscribe it onto a seated art.</p>'
    + rows.join('') + '</section>' : '';
}
