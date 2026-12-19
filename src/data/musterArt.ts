/** Body identity wins over the gathering Art, including substituted recruits.
 * Third-party bodies get the neutral joining gesture. */
export const RECRUIT_LOOKS = {
  cinderkin:       {ink:'#ff9c49',seconds:.80},
  palewisp:        {ink:'#9cddff',seconds:1.00},
  gnatling:        {ink:'#d7ee82',seconds:.68},
  marrowgrub:      {ink:'#edcc9a',seconds:.84},
  husk_swarmer:    {ink:'#efb353',seconds:.84},
  vermin_tide:     {ink:'#e0a586',seconds:.76},
  abyssal_broodling:{ink:'#6ae2e3',seconds:1.02},
  phantasm:        {ink:'#baeaff',seconds:1.12},
  companion:       {ink:'#a8efca',seconds:.76},
} as const;
export type RecruitKind=keyof typeof RECRUIT_LOOKS;
export function recruitKind(body:string):RecruitKind {
  return Object.prototype.hasOwnProperty.call(RECRUIT_LOOKS,body)?body as RecruitKind:'companion';
}
export const PARLEY_SIGNS={
  duty:{ink:'#f9ca67',seconds:1.6},
  company:{ink:'#f47960',seconds:1.42},
  cooling:{ink:'#e88e68',seconds:1.55}
} as const;
export type ParleySign=keyof typeof PARLEY_SIGNS;
export type MusterArt={kind:'musterSign';raised:true;witnessGap?:number} & (
  {stage:'recruit';device:RecruitKind}|{stage:'captain';device:ParleySign}|{stage:'tower'});
type MusterKey=`recruit_${RecruitKind}`|`captain_${ParleySign}`|'towerOccupant';
export const MUSTER_MOMENTS={} as Record<MusterKey,MusterArt>;
for(const device of Object.keys(RECRUIT_LOOKS) as RecruitKind[])
  MUSTER_MOMENTS[`recruit_${device}`]={kind:'musterSign',stage:'recruit',raised:true,device};
for(const device of Object.keys(PARLEY_SIGNS) as ParleySign[])
  MUSTER_MOMENTS[`captain_${device}`]={kind:'musterSign',stage:'captain',raised:true,device,witnessGap:29};
MUSTER_MOMENTS.towerOccupant={kind:'musterSign',stage:'tower',raised:true,witnessGap:36};
