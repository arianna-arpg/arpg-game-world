// Gameplay owns eligibility. Only the bits that actually changed are drawn.
// One station and one replicated effect regardless of how many services apply.
export const REST = { life:1, mana:2, lifeBank:4, manaBank:8, study:16 } as const;
export const WELCOME = {
  full:'gift_full', both:'gift_both', life:'gift_life', mana:'gift_mana', lesson:'gift_lesson',
  lessonLife:'gift_lesson_life', lessonMana:'gift_lesson_mana'
} as const;
export type Welcome = typeof WELCOME[keyof typeof WELCOME];
type Event='winter'|'frost'|'pit'|'sworn'|'tithe'|'underworld'|'aetherial'|'breach'|'care'|Welcome;
type Signal=Exclude<Event,'care'>|`care_${number}`;
export type ThresholdArt={kind:'threshold'; beat:Event; raised:true; seconds:number; mask?:number; witnessGap?:number};
export const thresholdKey=(s:Signal)=>`threshold_${s}` as const;
const art=(beat:Event,seconds=2.04,witnessGap?:number):ThresholdArt=>({kind:'threshold',raised:true,beat,seconds,witnessGap});
export const THRESHOLDS={
  threshold_winter:art('winter',2.32,68),
  threshold_frost:art('frost',2.24),
  threshold_pit:art('pit',2.26),
  threshold_sworn:art('sworn',2.72),
  threshold_tithe:art('tithe',2.86),
  threshold_underworld:art('underworld',2.24),
  threshold_aetherial:art('aetherial',2.28),
  threshold_breach:art('breach',2.04),
} as Record<ReturnType<typeof thresholdKey>,ThresholdArt>;
for(const gift of Object.values(WELCOME))THRESHOLDS[thresholdKey(gift)]=art(gift);
const all=Object.values(REST).reduce((m,flag)=>m|flag,0);
for(let mask=1;mask<=all;mask++)THRESHOLDS[thresholdKey(`care_${mask}`)]={...art('care'),mask};
export const gateArrival:ReadonlyMap<string,Signal>=new Map([['aetherial','aetherial'],['underworld','underworld']]);
export type ThresholdSignal=Signal;
// Service trays share the order layer. The station itself must still
// be visible, but part of its illustration may extend across a roof.
export const counterArt = new Set(Object.entries(THRESHOLDS)
  .filter(([,a])=>a.beat==='care'||a.beat.startsWith('gift_'))
  .map(([key])=>'world:'+key));
