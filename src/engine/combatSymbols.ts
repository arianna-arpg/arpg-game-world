import { COSMETICS, type CosmeticState } from './cosmetics';
import type { MendArt, MendCue } from './mendCue';

export type SymbolChannel = 'healing'|'damage';
export const SYMBOL_MODES = { paired:'Both', symbol:'Symbol only', number:'Number only', hidden:'Hidden' } as const;
export interface SymbolChoice {
  mode:keyof typeof SYMBOL_MODES;
  /** Omitted means the original symbol, even under a custom default. */
  look?:string;
}
export type SymbolPrefs = Record<string,SymbolChoice>;
const natural:Record<SymbolChannel,SymbolChoice> = {healing:{mode:'paired'},damage:{mode:'number'}};
const validKey = (key:string) => key.length<=200 && /^(healing|damage)(\/(art|effect|support|proc|type):[a-z0-9_.:-]+)?$/i.test(key);
function checked(pick:unknown,owned:(id:string)=>boolean):SymbolChoice|undefined {
  if(!pick || typeof pick!=='object')return;
  const {mode,look}=pick as SymbolChoice;
  if(typeof mode!=='string'||!Object.hasOwn(SYMBOL_MODES,mode))return;
  if(look===undefined)return {mode};
  if(typeof look==='string' && COSMETICS[look]?.slot==='combatSymbol' && owned(look))return {mode,look};
}
export function cleanSymbolPrefs(raw:unknown,owned:(id:string)=>boolean):SymbolPrefs|undefined {
  if(!raw || typeof raw!=='object'||Array.isArray(raw))return;
  const out:SymbolPrefs={};
  for(const [key,value] of Object.entries(raw)){
    if(!validKey(key))continue;
    const pick=checked(value,owned);
    if(pick)out[key]=pick;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Screen preferences are owned by the viewer. Never send another player's
 * collection or bindings with a character's network appearance. */
export function symbolsFor(prefs:SymbolPrefs|undefined,channel:SymbolChannel,source?:string,type?:string):SymbolChoice {
  if(!prefs)return natural[channel];
  return (source && prefs[channel+'/'+source]) || (type && prefs[channel+'/type:'+type]) ||
    prefs[channel] || natural[channel];
}
export const hasNumbers=(pick:SymbolChoice)=>pick.mode==='paired'||pick.mode==='number';
export const hasSymbol=(pick:SymbolChoice)=>pick.mode==='paired'||pick.mode==='symbol';
export function symbolDesign(pick:SymbolChoice):MendArt|undefined {
  return pick.look ? COSMETICS[pick.look]?.paint.symbol : undefined;
}
export function chooseSymbol(state:CosmeticState,key:string,pick:SymbolChoice|undefined,owned:(id:string)=>boolean):boolean {
  if(!validKey(key))return false;
  if(!pick){
    if(state.symbolPrefs){
      delete state.symbolPrefs[key];
      if(!Object.keys(state.symbolPrefs).length)delete state.symbolPrefs;
    }
    return true;
  }
  const value=checked(pick,owned);
  if(!value)return false;
  (state.symbolPrefs??={})[key]=value;
  return true;
}

export function dressedMend(m:MendCue|undefined,prefs:SymbolPrefs|undefined):MendCue|undefined {
  if(!m||!prefs)return m;
  // Simultaneous shares have a single meter. Prefer a chosen visible
  // binding, otherwise retain the native combined symbol.
  let pick=symbolsFor(prefs,'healing',m.symbolSource);
  if(m.pairedSource){
    const pair=symbolsFor(prefs,'healing',m.pairedSource);
    if(!hasSymbol(pick) || (prefs['healing/'+m.pairedSource] && hasSymbol(pair)))pick=pair;
  }
  if(!hasSymbol(pick))return;
  const paint=symbolDesign(pick);
  return paint ? {...m,shape:paint.shape,trim:paint.trim,tint:paint.tint??m.tint} : m;
}

/** Secondary damage has a stable identity even if the display name changes.
 * Build the receipts once so the hit path only reads existing objects. */
export interface NamedImpact { readonly source:string; readonly name:string; readonly type?:string }
const impactNames = {
  growthLash: {name:'Growth lash', type:'physical'},
  tentacle: {name:'Tentacle', type:'chaos'},
  maw: {name:'Maw', type:'physical'},
  trap: {name:'Trap', type:'chaos'},
  crystalBeam: {name:'Crystal beam'},
  reopenedWound: {name:'Reopened Wound', type:'physical'},
  swarm: {name:'Swarm'},
  gnaw: {name:'Gnaw'},
  grab: {name:'Grab', type:'physical'},
  arrears: {name:'Arrears', type:'untyped'},
  parry: {name:'Parry'},
  guardCounter: {name:'Guard counter', type:'physical'},
  impact: {name:'Impact', type:'physical'},
  bodySlam: {name:'Body slam', type:'physical'},
  counter: {name:'Counter', type:'physical'},
  thorns: {name:'Thorns', type:'physical'},
  riposte: {name:'Riposte', type:'physical'},
  overkill: {name:'Overkill'},
  reap: {name:'Reap', type:'chaos'},
  arc: {name:'Arc', type:'lightning'},
  imbuedHit: {name:'Imbued hit'},
  temporalEcho: {name:'Temporal Echo'},
  burrow: {name:'Burrow'},
  hazard: {name:'Hazard'},
  staticArc: {name:'Static Arc', type:'lightning'},
  glasswork: {name:'Glasswork'},
  fluxCollapse: {name:'Flux Collapse'},
  bipolarClash: {name:'Bipolar Clash'},
  rupture: {name:'Rupture', type:'physical'},
  creepingStolon: {name:'Creeping Stolon', type:'physical'},
  tether: {name:'Tether'},
  poolDischarge: {name:'Pool discharge'},
  environment: {name:'Environment', type:'untyped'},
  explosion: {name:'Explosion'},
  projectileAura: {name:'Projectile aura'},
  shatter: {name:'Shatter'},
};
export const IMPACTS = Object.fromEntries(Object.entries(impactNames).map(([id,entry])=>
  [id,{...entry,source:'effect:impact.'+id}])) as Record<keyof typeof impactNames,NamedImpact>;
