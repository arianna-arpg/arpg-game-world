/** A cleared den keeps its entrance usable. Each motif plays once on first return. */
export const DEN_RETURN_SECONDS = {
  seedRelease:2.45, kennelSlack:2.05, organRest:2.25, cruciblePour:2.35, sumpDrain:2.5,
  mawThaw:2.3, hagBroom:2.2, sphinxAnswer:2.4, mazePass:2.5, wyrmVent:2.3,
  silkCurtain:2.3, roostCinders:2.35, trenchAir:2.4, kilnShards:2.2, bowerOpen:2.3,
  herdDust:2.4, glacierSplit:2.35, huntTrail:2.5, ebbWrack:2.55, drumQuiet:2.15,
  windlassLift:2.3, geodeVein:2.3, waxFlow:2.45, larderGrass:2.2, middenScatter:2.3, watchHush:2.45,
} as const;
export type DenReturn = keyof typeof DEN_RETURN_SECONDS;
export const isDenReturn = (form:string): form is DenReturn =>
  Object.prototype.hasOwnProperty.call(DEN_RETURN_SECONDS, form);
