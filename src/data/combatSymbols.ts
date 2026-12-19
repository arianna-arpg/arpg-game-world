import { registerCosmetic, type CosmeticDef } from '../engine/cosmetics';
import type { MendArt } from '../engine/mendCue';

// One drawing recipe works at meter, Life orb, impact and preview scale.
// Awards reuse permanent account milestones. No new currency or event hooks.
function symbol(id:string,name:string,shape:MendArt['shape'],trim:MendArt['trim'],tint:string,
                description:string,acquire:CosmeticDef['acquire']={kind:'starter'}){
  registerCosmetic({id:'symbol_'+id,slot:'combatSymbol',name,description,acquire,
    collection:'The Illuminated Ledger',author:'Hollow Wake',paint:{symbol:{shape,trim,tint}}});
}
const travel=(n:number):CosmeticDef['acquire']=>({kind:'achievement',rows:[{ledger:'zones_explored',n,label:'Explore '+n+' zones'}],mode:'all'});
const quest:CosmeticDef['acquire']={kind:'achievement',rows:[{quest:true,label:'Complete a quest'}],mode:'all'};
symbol('leaf','Springwater','drop','leaf','#8eecd7','Two leaves unfold around a falling drop.');
symbol('vigil','Vigil','shield','halo','#a9dfea','A gold rim closes around a split shield.');
symbol('pulse','Heartbeat','pulse',undefined,'#75e4bb','A single pulse rises and settles.');
symbol('blade','Oathblade','sword','rays','#ffe19c','A bright blade drops between six rays.');
symbol('wings','First Flight','wing',undefined,'#efddbb','Paired feathers open from a pearl.');
symbol('ember','Cinder','flame','spray','#ffa862','Sparks lift from a small flame.');
symbol('moon','Night Tide','moon','wave','#b6d7ff','Ripples spread from a silver crescent.',travel(3));
symbol('bone','Marrow','joint','spray','#ffdfad','Ivory ribs close around a glint of marrow.',travel(5));
symbol('paw','Pack Sign','paw','leaf','#adeda3','Leaves part around a fresh paw print.',travel(10));
symbol('bell','Sanctuary','bell','wave','#fad69b','A swinging bell sends out paired echoes.',quest);
symbol('chalice','Red Communion','cup','plume','#ff7185','A crimson cup opens between pale wings.',travel(15));
symbol('crown','Royal Dawn','sun','crown','#ffcb74','A crown rises over a new sun.',travel(20));
