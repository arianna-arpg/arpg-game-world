const water = (seconds: number, surgeStatus = 'heatstroke') => ({seconds, surgeStatus});
export const QUENCH_CUES = {
  pool: water(1.50), soul: water(1.90), tide: water(1.65), depth: water(1.85), shelf: water(1.60),
};
export type QuenchForm = keyof typeof QUENCH_CUES;
export const quenchKey = (form: QuenchForm, surge: boolean) => `quench_${form}_${surge ? 'surge' : 'quiet'}` as const;
export type QuenchArt = {kind:'waterQuench'; form:QuenchForm; surge:boolean; raised:true};
export const QUENCH_MOMENTS = Object.fromEntries((Object.keys(QUENCH_CUES) as QuenchForm[]).flatMap(form =>
  [false,true].map(surge => [quenchKey(form,surge), {kind:'waterQuench', form, surge, raised:true}]))) as
  Record<ReturnType<typeof quenchKey>, QuenchArt>;
