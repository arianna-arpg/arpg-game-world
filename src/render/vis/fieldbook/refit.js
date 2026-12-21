import { Wild } from './wild.js';
import { Edges } from './edges.js';
import { Curios } from './curios.js';
import { Lapidary } from './lapidary.js';
import * as Relief from '../worldRelief';
// Edition 32. Retain authored silhouettes and soften the key lines at the
// brush, before compositing. Highlights and fine grain retain their weight.
export const Refit=(()=>{
 const minerals=new Set(('harvest_frostvein harvest_tideglass harvest_geode pyre_node rime_node gale_node stone_node riftshard charge_cell spent_cell waystone waystone_lit surge_stone concealed_font_shard_void_ready_obsidian concealed_font_shard_aether_ready_standing_stone concealed_font_shard_ley_ready_standing_stone concealed_ley_cap_dormant_standing_stone burial_mound scree_wake glitter_field_rock').split(' '));
 const margin=new Set(['smolderstone','larder_crag','geode_crack']);
 const stills=new Set(['still_ironbark_ready','still_ironbark_spent','ritual_brazier_cold','ritual_brazier_lit']);
 const homes={lych_gate:1.32,chair:1.24,stool:1.17,attic_stair:1.35,manor_stair:1.17,stairway:1.31,city_stair:1.23,shelf:1.32,hearth:1.23,bed:1.21,bar_counter:1.1,coat_rack:1.2,dresser:1.27,washstand:1.18,linen_chest:1.26,banquet_table:1.06,tavern_table:1.09,rug:1.1,grandfather_clock:1.15};
 const variants={
  harvest_gloomcap:['Glowshrooms','Rose caps'],ossuary_bone_stack:['Bound','Scattered'],
  sanguine_blister:['Blister','Vein cluster'],tavern_table:['Square','Round'],
  shelf:['Library','Apothecary','Keepsakes','Curios'],
  mudbrick_tumble:['Course','Fallen corner','Loose blocks'],masonry_heap:['Course','Fallen corner','Loose blocks']
 };
 const cracks=new Set(['ossuary_bone_stack','sanguine_blister','hollowed_rot_stump','alabaster_plinth_wreck','cairn_tumble','mudbrick_tumble','masonry_heap','singing_calcite_cluster']);
 const ids=new Set([...minerals,...margin,...stills,...Object.keys(homes),...Object.keys(variants),...cracks,'iron_fence','wyrm_coil','merc_bedroll','toll_arch','sewer_grate','candle_stand','font_shard_ley_ready','font_shard_ley_spent','font_shard_ley_shattered']);
 function tools(c,thin=true){
  const p=Edges.tools(c);if(!thin)return p;
  for(const [k,i] of Object.entries({shape:3,box:6,oval:6,dot:5,lance:7,arc:7,line:1})){
   const old=p[k];
   p[k]=(...a)=>{
    const w=a[i],f=a[i-1];
    if(w&&typeof f==='string'&&/^#[012345]/i.test(f)){
     a[i]=w>3.9?w-1.05:Math.max(.49,w*.52);
     if(/^#[12]\w{5}$/.test(f))a[i-1]=Wild.tone(f,.085)
    }
    return old(...a)
   }
  }
  return p
 }
 function chest(c){
  Lapidary.paint(c,'tools',0,null,({P,beam,pin,base,wood,honey,iron,metal,cream,ink,ivory})=>{
   const {box,oval,grad,line}=P;
   base(0,9,39,17,wood);
   for(let j=0;j<3;j++)beam(-35,-33+j*6,35,-33+j*6,6,wood);
   for(const x of [-34,-18,18,34])beam(x,-35,x,-17,4,iron);
   box(-35,-15,70,28,grad(0,-15,0,9,'#170f18','#693d29'),ink,1);
   for(const j of [-1,1])beam(j*35,-16,j*35,18,5,wood);
   for(let i=0;i<3;i++){
    let x=i*10-25;
    oval(x,-4,4,8,i===1?'#8eada9':'#a67947',ink,.77);beam(x,-9,x,-17,4,metal);
    line(cream,.93,x-2,-8,x-2,-3)
   }
   for(const x of [10,19,27]){beam(x-4,4,x,-13,2.8,metal);oval(x,-14,3,5,ivory,ink,.73);oval(x,-15,1.84,3,iron)}
   for(let j=0;j<3;j++)beam(-35,5+j*6,35,5+j*6,6,j?wood:honey);
   for(const x of [-25,25]){beam(x,3,x,20,5,iron);pin(x,6,1.46);pin(x,17,1.4)}
   box(-5,5,10,8,metal,ink,.77);pin(0,9,2)
  })
 }
 function cut(k,d){return d?.cut??(d?.pos&&variants[k]?Relief.stockRoll(d.pos,variants[k].length):0)}
 return {minerals,margin,stills,homes,variants,cracks,ids,tools,bundle:Relief.mortuaryBundle,chest,cut}
})();
