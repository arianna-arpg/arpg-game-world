import type { BountyPosting } from './bountyboard';
import type { ObjectiveSpec } from './zones';

// No message matching. Art follows the actual challenge, resource or
// live source on the accepted posting. The issuing board owns the bearing.
export const CONTRACT_COLORS = {
  clear:'#b6cf6f',
  waves:'#69c8eb',
  boss:'#ed6c67',
  spawners:'#cfbb66',
  beacon:'#60dee6',
  procession:'#f7b152',
  bounty:'#dc9655',
  offering:'#fa7972',
  puzzle:'#b593ff',
  leyline:'#53edd3',
  rifts:'#d28ee3',
  pyres:'#ff9352',
  unearth:'#dab367',
  lair:'#d7d8ac',
  package:'#c29eff',
  venture:'#ec9c65',
  amberbole:'#ffd062',
  gloomcap:'#a8e8d8',
  geode:'#c8a8ff',
  sunstone:'#ffd890',
  frostvein:'#bfe8ff',
  marrowheap:'#ded2b8',
  cinderbloom:'#ff9a50',
  tideglass:'#8ae3dc',
  cropstone:'#e5b14b',
  aetherbloom:'#fff0b8',
  omen:'#ba97fa',
  lift:'#88c6fe',
  cull:'#f59474',
  survey:'#77cfcc',
  trail:'#b5ce6a',
  key:'#c6a4ff',
  expedition:'#7edcac',
  passage:'#f3c573',
  summons:'#e388ec',
  hunt:'#b7ce61',
  fractures:'#7dbaf3',
  worldboss:'#ed8e7d',
  harborhold:'#75dfca',
  fallen:'#ef6a5a',
  lostHunt:'#b7ce61',
  lostRift:'#7dbaf3',
  lostBoss:'#bd9abe',
  lostSummons:'#e388ec',
  lostGate:'#eac880',
  sealed:'#e2bd79', lost:'#b7b1aa', gather:'#c9df80',
} as const;
export type ContractMark=keyof typeof CONTRACT_COLORS;
export type ContractOutcome='ready'|'failed'|'void';
export type ContractArt={
  kind:'contract'; mark:ContractMark; outcome:ContractOutcome; raised:true; witnessGap:number;
};

const objectives:Partial<Record<ObjectiveSpec['kind'],ContractMark>>={
  clear:'clear', waves:'waves', boss:'boss', spawners:'spawners', beacon:'beacon', procession:'procession', bounty:'bounty', offering:'offering', puzzle:'puzzle', leyline:'leyline', rifts:'rifts', pyres:'pyres', unearth:'unearth', lair:'lair', package:'package', venture:'venture'
};
const resources={
  amberbole:'amberbole', gloomcap:'gloomcap', geode:'geode', sunstone:'sunstone', frostvein:'frostvein', marrowheap:'marrowheap', cinderbloom:'cinderbloom', tideglass:'tideglass', cropstone:'cropstone', aetherbloom:'aetherbloom'
} as const satisfies Record<string,ContractMark>;
export type GatherMark=typeof resources[keyof typeof resources]|'gather';
export function gatherMark(id?:string):GatherMark {
  return id&&Object.prototype.hasOwnProperty.call(resources,id)?resources[id as keyof typeof resources]:'gather';
}
const deeds:Record<string,ContractMark>={
  cull:'cull',survey:'survey',trail:'trail',puzzle:'key',expedition:'expedition',
  passage:'passage',summons:'summons',
};
const answers:Record<string,ContractMark>={
  hunt:'hunt',fractures:'fractures',worldboss:'worldboss',harborhold:'harborhold',
};
const departed:Record<string,ContractMark>={
  hunt:'lostHunt',fractures:'lostRift',worldboss:'lostBoss',
};
function lookup(table:Partial<Record<string,ContractMark>>,key?:string):ContractMark|undefined {
  return key && Object.prototype.hasOwnProperty.call(table,key) ? table[key] : undefined;
}
export function contractMark(p:BountyPosting,outcome:ContractOutcome,objective?:ObjectiveSpec['kind'],resource?:string):ContractMark {
  if(outcome==='failed')return 'fallen';
  if(outcome==='void'){
    if(p.kind==='summons')return 'lostSummons';
    if(p.kind==='passage')return 'lostGate';
    return lookup(departed,p.answer?.source)??'lost';
  }
  switch(p.kind){
    case 'charge':return lookup(objectives,objective)??'sealed';
    case 'gather':return gatherMark(resource);
    case 'answer':return lookup(answers,p.answer?.source)??'sealed';
    case 'errand':return p.face==='lift'?'lift':'omen';
    default:return lookup(deeds,p.kind)??'sealed';
  }
}
export const contractKey=(mark:ContractMark)=>`contract_${mark}` as const;
export const CONTRACT_SECONDS=1.96;
export const CONTRACT_MOMENTS={} as Record<ReturnType<typeof contractKey>,ContractArt>;
const withdrawn = new Set<ContractMark>(['lost','lostHunt','lostRift','lostBoss','lostSummons','lostGate']);
for(const mark of Object.keys(CONTRACT_COLORS) as ContractMark[]){
  const outcome=mark==='fallen'?'failed':withdrawn.has(mark)?'void':'ready';
  CONTRACT_MOMENTS[contractKey(mark)]={kind:'contract',mark,outcome,raised:true,witnessGap:54};
}
