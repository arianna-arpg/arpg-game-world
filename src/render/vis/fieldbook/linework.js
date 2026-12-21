import { Wild } from './wild.js';
// Fieldbook 33. Keep silhouette and engraving separate. The underside
// borrows a little reflected light from the material filling the shape.
// Heavy structural strokes (chains, branches, shafts) keep their core.
export const Linework=(()=>{
 const cache=new Map();
 let hits=0;
 function key(s){
  if(cache.has(s))return cache.get(s);
  const rgb=parseInt(s.slice(1,7),16),v=((rgb>>16)*3+((rgb>>8)&255)*6+(rgb&255))*.1;
  const a=s.length===9?parseInt(s.slice(7),16)/255:1;
  const strength=a<.62?0:Math.max(0,Math.min(1,(88-v)/42));
  cache.set(s,strength);return strength
 }
 function stroke(c,fill,s,w,path){
  const k=typeof s==='string'&&s[0]==='#'&&(s.length===7||s.length===9)&&w>1.03&&w<5.2?key(s):0;
  if(!k){c.strokeStyle=s;c.lineWidth=w;path?c.stroke(path):c.stroke();return}
  hits++;
  const surface=typeof fill==='string'&&/^#[a-f0-9]{6}$/i.test(fill)?fill:'#ad9988';
  const shade=Wild.mix(s.slice(0,7),surface,(fill?.17:.115)*k);
  c.strokeStyle=shade+s.slice(7);
  c.lineWidth=w-k*(fill?Math.min(w*.53,(w-.9)*.84):Math.min(.81,Math.max(0,w-1)*.51));
  path?c.stroke(path):c.stroke()
 }
 // Scale is applied to the scene artwork, never to the underlying survey
 // or the interaction footprint. Keep floor warnings and moving traps 1:1.
 function scale(k){
  if(/^(gate_arch|gate_pylon|rootwild_seedbed_gate|rootway_gate|vault_gate|sepulcher_gate|windlass_gate|wayshrine|ashen_kennel_gate)$/.test(k))return 1.21;
  if(/^(sinking_coffer_|caravan_(envoy|sledge|wain)_|fallen_|scavenger_grave|casket_|iron_cage_)/.test(k))return 1.13;
  if(/^(muster_horn|bell_jar|offering_urns|ruin_lever|dart_maw|toll_post|grave_perched_crow|kindled_wick|blood_chalice|gutterglow_mote|wayfarer_fire|smuggler_rig_peg)/.test(k))return .82;
  if(/^(scrying_|maw_(plant|gullet|idol)|well_|survey_spire|instrument_|regent_door|stone_cistern|colossus_fist|hellforge_anvil|tender_idol|taproot_throat|boulder_cradle|altar_plinth|whelping_den)/.test(k))return 1.1;
  if(/^(guide_|cask_|driftwood_litter|wicker_grain_hamper|tar_slick_puddle|debris_|gloam_lantern_gourd|peat_grub_mound|brood_chitin_clutch|rime_glazed_ewer|smuggler_stash)/.test(k))return .89;
  return 1
 }
 return {stroke,scale,reset:()=>{hits=0},count:()=>hits}
})();
