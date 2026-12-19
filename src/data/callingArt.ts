/** A crest belongs to its recipient. A site's response belongs to the site.
 * Keep the three lifetimes independent from interaction and reward timing. */
export const CALLING_STYLE = {
  crest:  { seconds:2.48, radius:42, gap:34 },
  heard:  { seconds:2.45, radius:36, gap:0 },
  silent: { seconds:1.82, radius:31, gap:0 },
} as const;
export type CallingStage = keyof typeof CALLING_STYLE;
export const CALLINGS = [
  'warbringer', 'gravebinder', 'wildstalker', 'archmage',
  'hierophant', 'greenwarden', 'plaguelord', 'shadowdancer',
  'bloodreaver', 'stormweaver', 'spellblade', 'bastion',
  'corsair', 'ashborn', 'exsanguinator', 'stonewrought',
  'harborwarden', 'packwarden', 'groundbreaker', 'spearhead',
  'swordsaint', 'pitfighter', 'thornwall', 'impaler',
  'enginewright', 'bannerlord', 'warchanter', 'veilweaver',
  'chronarch', 'stillmind', 'swarmlord',
] as const;
export type Calling = typeof CALLINGS[number];
export const SHRINES = {
  greenwarden: 'class',
  stonewrought: 'class',
  packwarden: 'class',
  swordsaint: 'class',
  enginewright: 'class',
  stillmind: 'open',
  swarmlord: 'class',
  harborwarden: 'open',
} as const satisfies Partial<Record<Calling, 'class'|'open'>>;
export type Shrine = keyof typeof SHRINES;
type Form = {stage:'crest';device:Calling}|{stage:'heard'|'silent';device:Shrine};
export type CallingArt = Form & {kind:'calling'; raised:true; witnessGap:number};
type Restricted = {[K in Shrine]: typeof SHRINES[K] extends 'class' ? K : never}[Shrine];
type CallingKey = `calling_crest_${Calling}` | `calling_heard_${Shrine}` | `calling_silent_${Restricted}`;
export const CALLING_MOMENTS = {} as Record<CallingKey,CallingArt>;
export function callingKey(stage:CallingStage, id:string):CallingKey | undefined {
  const key=`calling_${stage}_${id}`;
  return key in CALLING_MOMENTS ? key as CallingKey : undefined;
}
function register(form:Form) {
  CALLING_MOMENTS[`calling_${form.stage}_${form.device}` as CallingKey] = {
    ...form,kind:'calling',raised:true,witnessGap:CALLING_STYLE[form.stage].gap,
  };
}
for (const device of CALLINGS) register({stage:'crest',device});
for (const device of Object.keys(SHRINES) as Shrine[]) {
  register({stage:'heard',device});
  if (SHRINES[device]==='class') register({stage:'silent',device});
}
