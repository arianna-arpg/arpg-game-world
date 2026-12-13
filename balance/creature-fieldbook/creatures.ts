import type { MonsterDef } from '../../src/data/monsters';

type Traits = Omit<MonsterDef,'id'|'name'|'color'|'shape'|'look'|'radius'>;
function creature(id:string,name:string,color:string,radius:number,traits:Traits):MonsterDef {
  return {id,name,color,radius,shape:'oval',look:id,...traits};
}
interface FieldNote {
  creature: MonsterDef;
  group: string;
  role: string;
  habitat: string;
  tell: string;
}
const wildlife=(life:number,speed:number):Traits=>({
  faction:'beast',tags:['beast'],tag:'critter',xp:0,drops:0,noNemesis:true,
  base:{life,moveSpeed:speed,mana:0},skills:[],
  brain:{type:'basic',morale:{skittish:{radius:100,duration:[1.1,1.9]}}}
});

// Preview data only. Each entry keeps the stable 3D identity. New faction
// labels remain proposals until their relations are designed for the game.
export const fieldNotes: FieldNote[]=[
  {creature:creature('deepsea_lionfish_thorncaller','Lionfish Thorncaller','#bb7665',22,{
    faction:'hadal_kindred',tags:['aquatic'],xp:31,base:{life:78,moveSpeed:106,mana:68,manaRegen:5},
    skills:['barb_spit','venom_bolt'],brain:{type:'strafer'}}),
    group:'Hadal Kindred',role:'Venom caster',habitat:'Outer reef shelves',
    tell:'The two striped fans open around the head. Read the pale spines to find the axis of its next shot.'},
  {creature:creature('fauna_pall_moth','Pall Moth','#9586a5',8,{
    ...wildlife(7,124),flier:true,levitates:true}),
    group:'Wild Atlas',role:'Passive pollinator',habitat:'Pale flowers in burial galleries',
    tell:'Four cream tears repeat along its scalloped wings. When disturbed it lifts the veils and slips away.'},
  {creature:creature('marrow_ballista','Marrow Ballista','#b5a18a',46,{
    faction:'demon',tags:['demon'],xp:47,base:{life:155,moveSpeed:67,mana:45,manaRegen:4},
    skills:['bone_arrow','bonespray'],brain:{type:'artillery',move:{hold:320,band:[.7,1.2]}}}),
    group:'Iron Grind',role:'Living artillery',habitat:'The firing ranks of the Iron Grind',
    tell:'Four knuckles anchor the body while the shoulders draw the rib bow. Its narrow arrow and costly bone fan reward different spacing.'},
  {creature:creature('fauna_ferryleaf_coracle','Ferryleaf Coracle','#89a68a',14,{
    ...wildlife(12,93)}),
    group:'Wild Atlas',role:'Passive surface skimmer',habitat:'Slackwater beside flooded crossings',
    tell:'A gold rim outlines the hollow hull. Its four oars bank the animal away from a disturbance.'},
  {creature:creature('empyrean_opal_lancer','Opal Lancer','#adc1aa',23,{
    faction:'empyrean',tags:['humanoid'],xp:40,base:{life:126,armor:16,moveSpeed:117,mana:52,manaRegen:4},
    skills:['couched_lance','phalanx_thrust'],brain:{type:'juggernaut'}}),
    group:'Empyrean Host',role:'Winged lancer',habitat:'The High Court stair',
    tell:'A fine gold hoop stays centered as the ivory lance draws back along one flank. The point gives away the thrust before the wings move.'},
  {creature:creature('fungal_earthstar_clasp','Earthstar Clasp','#a79169',17,{
    faction:'fungal',tags:['fungal'],xp:17,base:{life:58,moveSpeed:52,mana:35,manaRegen:3},
    skills:['spore_burst','claw'],brain:{type:'basic'}}),
    group:'Fungal',role:'Ground ambusher',habitat:'Dry leaf litter at the mycelial edge',
    tell:'Six peeling lobes surround one dark spore pore. Leave the ring when its rooted tips begin to curl.'},
  {creature:creature('fauna_thimble_mole','Thimble Mole','#81707a',9,{
    ...wildlife(18,68),temper:'wary',brain:{type:'basic',move:{style:'hold'}},detection:.15}),
    group:'Wild Atlas',role:'Neutral burrower',habitat:'Chalk banks between old bones',
    tell:'The star nose stays close to the ground. One broad digging glove rises like a shield when the mole is crowded.'},
  {creature:creature('hush_lantern_guide','Hush Lantern Guide','#9691a9',18,{
    faction:'vacant',tags:['undead'],xp:25,base:{life:64,moveSpeed:86,mana:76,manaRegen:5},
    skills:['lure_lantern','umbral_lance'],brain:{type:'caster'}}),
    group:'Vacant',role:'Decoy caster',habitat:'Unlit processional roads',
    tell:'Three cold lights drift behind the empty cowl. The warm light in its extended hand marks the decoy lantern.'},
  {creature:creature('fauna_candlewick_vixen','Candlewick Vixen','#ad614b',11,{
    ...wildlife(23,187),brain:{type:'basic',morale:{skittish:{radius:140,duration:[1.6,2.6]}},move:{style:'juke'}}}),
    group:'Wild Atlas',role:'Passive seed disperser',habitat:'Yew roots and mossy barrows',
    tell:'Three amber wicks flare from separate wine-red plumes. Their sweep signals flight from the berry patch.'},
  {creature:creature('empyrean_hound','Gilt-Collared Courser','#b57545',21,{
    faction:'empyrean',tags:['beast'],xp:18,base:{life:56,moveSpeed:196,mana:32,manaRegen:4},
    skills:['panther_pounce','fang_strike'],brain:{type:'basic'}}),
    group:'Empyrean Host',role:'Flanking hound',habitat:'The outer flank of a Host patrol',
    tell:'The teal saddlecloth and stepped gorget hold steady behind the long muzzle. Its forward snap closes the last gap on a straggler.'}
];
