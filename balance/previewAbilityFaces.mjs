import { abilityArtworkUrl } from '../src/render/abilityArtwork';
import { loadAbilityArtwork } from '../src/render/abilityArtworkCache';

/** Encounter captures replace the loadout after normal game-entry preloading. */
export async function preparePreviewFaces(kind, ids) {
  await Promise.all(ids.map(async id => {
    const url = abilityArtworkUrl(kind, id);
    if (!url || !await loadAbilityArtwork(url)) throw Error('Preview could not decode selected '+kind+' artwork for '+id);
  }));
}
