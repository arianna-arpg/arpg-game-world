import { mixHex } from '../core/math';
import { tellPortraitDress } from '../engine/tells';
import { MONSTERS, FACTIONS, type MonsterDef } from '../data/monsters';
import { portraitSubjectOf, type PortraitDefLike, type PortraitSubject } from './vis/portrait';

/** def → the portrait fabric's def-like. The fabric is vis-pure and cannot
 *  read FACTIONS, so the faction's horn style is stamped here (exactly the
 *  derivation drawActor makes for live bodies). THE TELL FABRIC's book
 *  face is stamped here too (portrait.ts stays vis-pure): def-level tells
 *  render at their sane default value — the worn gauge rides the
 *  extraParts lane (baked, static pose), tint and adorn swap pre-bake. */
export function portraitDefOf(def: MonsterDef): PortraitDefLike {
  const like: PortraitDefLike = { ...def, demonHorns: !!FACTIONS[def.faction ?? '']?.nubHorns };
  if (def.tells?.length) {
    const dress = tellPortraitDress(def.tells);
    if (dress.parts?.length) like.extraParts = [...(like.extraParts ?? []), ...dress.parts];
    if (dress.tint) like.color = mixHex(like.color, dress.tint.color, dress.tint.f);
    if (dress.adorn) like.adorn = dress.adorn;
  }
  return like;
}

/** The resolved portrait subject — composite parts expanded from the live
 *  registry so a leviathan's page wears its claws. */
export function bestiarySubject(def: MonsterDef): PortraitSubject {
  return portraitSubjectOf(portraitDefOf(def), {
    resolvePart: id => {
      const p = MONSTERS[id];
      return p ? portraitDefOf(p) : undefined;
    },
  });
}
