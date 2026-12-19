/** Profiles shared by marsh lamps, their carriers, and the Haunting's material transitions. */
export const FEN_LIGHTS = {
  frost: { look:'fen_calyx', glow:'#c4f4e6', rim:'#719cae', core:'#f1fff0' },
  flame: { look:'fen_cinder', glow:'#ffb15d', rim:'#a05b46', core:'#fff2ad' },
  grave: { look:'fen_votive', glow:'#a9dfec', rim:'#708799', core:'#f0e6d4' },
  gloam: { look:'fen_lantern', glow:'#cfbce7', rim:'#837693', core:'#ffdf86' },
} as const;
export type FenForm=keyof typeof FEN_LIGHTS;
export const FEN_BEATS = { found:2.35, kindle:1.4, seek:1.65, aim:1.4, ride:1.75, returned:2.25, freed:1.75, spent:1.35, trail:2.1 } as const;
export type FenBeat=keyof typeof FEN_BEATS;
export const GRIEF_BEATS = { intact:2.25, cracked:2.25, walks:2.4, wounded:2.4, shatter:1.95, release:2.35, dawn:1.85, trail:2.15 } as const;
export type GriefBeat=keyof typeof GRIEF_BEATS;
export const fenKey=(form:FenForm, beat:FenBeat)=>`fen_${form}_${beat}` as const;
export const griefKey=(beat:GriefBeat)=>`grief_${beat}` as const;
export type SpiritArt={kind:'fenLamp';form:FenForm;beat:FenBeat}|{kind:'haunt';beat:GriefBeat};
export const SPIRIT_MOMENTS=Object.fromEntries([
  ...Object.keys(FEN_LIGHTS).flatMap(key=>Object.keys(FEN_BEATS).map(stage=>{
    const form=key as FenForm,beat=stage as FenBeat;
    return [fenKey(form,beat),{kind:'fenLamp',form,beat}];
  })),
  ...Object.keys(GRIEF_BEATS).map(stage=>{const beat=stage as GriefBeat;return [griefKey(beat),{kind:'haunt',beat}];}),
]) as Record<ReturnType<typeof fenKey>|ReturnType<typeof griefKey>,SpiritArt>;
