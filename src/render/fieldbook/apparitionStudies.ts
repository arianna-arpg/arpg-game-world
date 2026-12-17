import {study as refine} from './passEleven';
import {study} from './passTen';
import type {Brush} from './portraitInk';
const colors:Record<string,string>={
  apparition_warrior:'#d8b06a',
  apparition_magician:'#7a9aff',
  apparition_rogue:'#5a5c57',
  apparition_berserker:'#e05545',
  apparition_sorcerer:'#ce7eac',
  apparition_ranger:'#8ac860',
  apparition_guardian:'#EAF6F9',
  apparition_summoner:'#b08ae8',
  apparition_swashbuckler:'#6ab8d8',
  apparition_juggernaut:'#80ccff',
  apparition_pyromancer:'#ffa64d',
  apparition_assassin:'#2d4f83',
  apparition_necromancer:'#a6c87a',
  apparition_cleric:'#8ae0a8',
  apparition_tamer:'#a8c87a',
  apparition_breaker:'#c8824a',
  apparition_vanguard:'#d8c07a',
  apparition_blademaster:'#c8d8e8',
  apparition_brawler:'#d8885a',
  apparition_sentinel:'#9ab0a8',
  apparition_lancer:'#b8c8a0',
  apparition_trapper:'#a8905a',
  apparition_warlord:'#e0b060',
  apparition_skald:'#c890d8',
  apparition_beguiler:'#b878c8',
  apparition_chronomancer:'#88d8d8',
  apparition_ascetic:'#e8e0c8',
  apparition_hivecaller:'#b8c84a',
  apparition_wallwright:'#b0a890',
  apparition_matador:'#d84a5a',
  apparition_flagellant:'#c05838',
  apparition_falconer:'#c8a86a',
  apparition_sharper:'#c8b078',
  apparition_firebrand:'#e07040',
  apparition_runeweaver:'#8a9ae8',
  apparition_resonator:'#88c8b8',
  apparition_spellblade:'#e8bd78',
  apparition_cryomancer:'#a6def0',
  apparition_apothecary:'#a6cd79',
  apparition_unknown:'#5a5a72',
};

const steel='#778599',bright='#d7e3eb',leather='#895632',brass='#c99344',night='#26223c',aether='#aae7e6',coal='#362b42';
type Cut='guard'|'mail'|'wrap'|'robe'|'cloak'|'stride'|'hide'|'vest';
type Face='bascinet'|'greathelm'|'visor'|'hood'|'veil'|'mask'|'cowl'|'hair'|'band'|'hat'|'tonsure'|'votive';
type Hand=(s:number,angle:number,paint:()=>void)=>void;
type Detail=(d:Brush,col:string,hand:Hand)=>void;

// hand() supplies its own mirror, while pair() mirrors the entire brush.
function both(paint:(s:number)=>void){paint(1);paint(-1)}

// Mu puts these figures side by side. Keep each class dye and shoulder
// width, with the same pale glints and dissolving train under every kit.
function spirit(id:string,cut:Cut,face:Face,mark:string,r:number,detail:Detail){
  const key='apparition_'+id;
  const paint=(current:boolean)=>(d:Brush)=>{
    const {t,at,pair,layer,tint,shade,e,oval,p,b,l,cord,hook,fleck}=d;
    const col=colors[key],cloth=shade(col,.39),trim=tint(col,.43);
    const heavy=cut==='guard'||cut==='mail',robed=cut==='robe'||cut==='wrap',fur=cut==='hide',quick=cut==='stride';
    const w=heavy?54:quick?28:cut==='cloak'?39:34,reach=quick?55:heavy?42:39;
    function hand(s:number,a:number,paint:()=>void){
      at(reach+s*t*(quick?26:13),s*(w+19),a+.14*s*t,paint,1,s);
    }
    const length=robed?112:quick?91:heavy?64:81;
    pair(s=>{
      hook(cloth,27,4,17,-48,w+15,-length,22+16*s*t);
      hook(trim,5,-19,18,-length*.68,32,-length-13,21+s*t*20);
      if(!robed){
        const x=-42-s*t*17;
        cord(coal,21,-16,13,x,w*.68);oval(cloth,x-5,w*.72,16,12);
      }
      cord(cloth,heavy?23:15,-8,21,-9,w+24,reach+s*t*(quick?26:13),w+19);
    });
    both(s=>hand(s,0,()=>{oval(coal,0,0,11,12);l(trim,5,-13,-10,-14,9)}));
    if(robed){
      if(cut==='wrap'){
        b(col,31,0,-2,-47,-98,-42,-75,0,-93,35,2,44);
        for(let i=-2;i<=1;i++)l(cloth,4,-63+i*11,-30,-42+i*12,3,-54+i*12,32);
      }else{
        for(let j=-2;j<=2;j++)hook(j%2?cloth:col,23,8,11*j,-45,24*j,-116+15*Math.abs(j),16*j+16*t);
      }
    }else if(cut==='cloak'){
      p(col,10,0,-7,-48,-96,-59,-74,-20,-113,5,-85,12,-92,46,-12,42);
      pair(()=>hook(cloth,13,-4,12,-51,27,-82,39));
    }
    oval(cloth,-10,0,heavy?47:38,w*.84);
    pair(()=>{
      if(fur){
        for(let i=0;i<3;i++)hook(i%2?col:trim,17,5,18+i*7,-43,42+i*8,-59-i*9,30-i*6);
      }else if(heavy){
        p(col,-42,26,-11,17,18,36,6,69,-36,61);
        l(trim,5,-36,30,-30,54,1,60);fleck(brass,5,43,6);
        if(cut==='guard')hook(steel,16,-34,18,-41,34,-19,51);
      }else if(!quick){
        oval(col,-11,32,22,15,-.46);hook(trim,6,-24,39,-14,48,11,29);
      }else hook(col,16,7,24,-13,37,-42,31);
      l(trim,4,-31,w*.38,8,w*.6,17,w*.39);
    });
    if(cut==='mail'||cut==='vest')l(leather,8,-30,-25,-13,0,-23,29);
    const under=current&&(face==='votive'||face==='mask');
    if(under)detail(d,col,hand);
    layer('head',()=>at(20+(quick?9:3)+4*t,0,t*.12,()=>{
      const eyes=()=>pair(()=>fleck(aether,20,11,4.5));
      oval(night,4,0,26,27);
      if(face==='bascinet'||face==='greathelm'||face==='visor'){
        const large=face==='greathelm';
        p(large?steel:col,-41,0,-22,-26,24,-32,12,-15,large?37:27,0,12,15,24,32,-22,26);
        pair(()=>{l(trim,4,-30,6,-18,21,11,25);l(steel,5,29,6,32,15)});
        hook(large?col:bright,9,16,0,-18,4,face==='visor'?-62:-36,0);
        if(large)for(let j=-1;j<=1;j++)l(ironDark,3,26,6*j,32,6*j);
        eyes();
      }else if(current&&(face==='mask'||face==='votive')){
        // Same open face as the hooded classes. Keep the porcelain and
        // enamel as a folded rim behind the brow, clear of both pupils.
        const piping=face==='mask'?bright:id==='spellblade'||id==='cleric'?brass:trim;
        b(col,-49,1,-19,-40,25,-30,21,0,25,30,-19,40);
        pair(()=>hook(piping,10,19,24,-11,33,-37,2));
        oval(night,12,0,22,25);
        pair(()=>fleck(aether,22,11,5.6));
        if(face==='mask')d.gem(bright,-14,0,14);
        else if(id==='runeweaver')d.l(bright,4,-28,0,-17,-9,-9,0,-17,9,-28,0);
        else if(id==='spellblade')hook(brass,11,-14,0,-30,-6,-57,0);
      }else if(face==='mask'||face==='votive'){
        p(face==='votive'?trim:bright,-25,0,-6,-31,27,-18,39,0,27,18,-6,31);
        pair(()=>{e(night,16,11,9,4,-.59);fleck(col,18,10,3)});
        if(face==='votive')l(brass,4,-23,0,32,0);
      }else if(face==='band'||face==='hair'||face==='tonsure'){
        if(face!=='tonsure')for(let j=-2;j<=2;j++)hook(j%2?col:cloth,15,6,j*9,-24,17*j,-48+3*j*j,19*j+8*t);
        else{oval(trim,-5,0,23,25);ringMark()}
        function ringMark(){d.ring(brass,4,-6,0,17)}
        if(face==='band')l(trim,8,-5,-28,9,0,-5,28);
        eyes();
      }else{
        if(face==='hat'){
          oval(cloth,-6,0,22,52,.13);oval(col,-14,0,26,31);l(brass,5,0,-27,6,0,0,27);
          hook(bright,11,-3,-17,-34,-60,-81,-43+t*12);
        }else{
          if(face==='cowl')b(col,-51,0,-8,-43,37,-23,20,0,37,23,-8,43);
          else p(col,31,-20,-9,-32,face==='veil'?-73:-39,0,-9,32,31,20);
          oval(night,16,0,14,21);
          pair(()=>hook(trim,6,27,18,11,36,-21,14));
          if(face==='veil')l(cloth,8,28,-17,34,2,28,17);
        }
        eyes();
      }
    },heavy?1.06:.96));
    if(current&&id==='juggernaut'){
      // Match the steel of the helm. Close both hands into plated fists.
      both(s=>hand(s,s*.19,()=>{
        p(steel,-26,-22,4,-30,24,-18,24,19,1,30,-29,18);
        l(col,7,-16,-19,-20,3,-16,19);
        for(let j=-1;j<=1;j++){
          const x=j?15:21;
          p(bright,x-11,j*13-6,x+7,j*13-6,x+11,j*13,x+5,j*13+6,x-11,j*13+6);
        }
        fleck(col,-6,0,7);
      }));
      for(let j=-1;j<=1;j++)p(steel,-16,17*j,-43,17*j-12,-79,22*j,-53,17*j+9);
    }else if(!under)detail(d,col,hand);
  };
  study(key,'Upright',id+' apparition',mark,r,paint(false));
  if(face==='mask'||face==='votive'||id==='juggernaut'){
    const motif=id==='juggernaut'?'paired steel fists':id==='beguiler'?'porcelain hood and split ribbons':mark;
    refine(key,'Upright',id+' apparition',motif,r,paint(true));
  }
}
const ironDark='#303042';
type Board='buckler'|'kite'|'wall'|'legion'|'star';
function shield(d:Brush,hand:Hand,col:string,n:Board){
  const {t,bone,gold,at,pair,layer,oval,ring,p,b,l,hook,fleck}=d;
  layer('board',()=>hand(-1,.07,()=>at(-5,13,.03*t,()=>{
    if(n==='buckler'){oval(steel,0,0,32);ring(bright,4,0,0,27);l(col,7,-22,-14,22,14)}
    if(n==='kite'){
      p(steel,-57,0,-22,-27,26,-27,46,0,26,27,-22,27);
      p(col,-46,0,-14,-20,19,-20,36,0,19,20,-14,20);l(brass,5,-44,0,34,0);
    }
    if(n==='wall'){
      p(ironDark,-59,-21,47,-32,62,-17,62,17,47,32,-59,21);
      for(let j=-1;j<=1;j++)l(steel,13,-48,14*j,49,18*j);
      for(const x of [-32,32])l(col,7,x,-22,x,22);
    }
    if(n==='legion'){
      b('#823739',-41,-27,44,-30,54,0,44,30,-41,27,-51,0);
      pair(()=>{l(gold,5,-38,20,38,20);hook(col,9,-28,4,12,21,37,1)});
    }
    if(n==='star')for(let j=0;j<8;j++)at(0,0,.785*j,()=>p(j%2?col:steel,-9,-19,22,-14,44,0,24,12,-9,13));
    oval(n==='buckler'?col:brass,0,0,13);fleck(bone,0,0,6);
  })));
}
function blade(d:Brush,thin=false){
  const {gold,p,l,cord,hook}=d;
  cord(leather,6,-14,0,19,0);l(gold,5,17,-12,19,12);
  if(thin)hook(bright,6,16,0,65,0,129,-4);
  else{p(steel,19,-6,78,-7,103,0,78,7,19,6);l(bright,4,24,-3,98,0)}
}
function quiver(d:Brush){
  const {bone,at,p,l,hook}=d;
  at(-29,-19,.46,()=>{
    for(let j=-1;j<=1;j++){l(leather,4,-9,j*8,-65,j*9);hook(bone,8,-57,j*9,-66,j*10,-81,j*12)}
    p(leather,-43,-16,8,-12,8,12,-43,16);l(brass,5,-39,-15,-39,15);
  });
}
function bow(d:Brush,hand:Hand,short=false){
  const {t,bone,at,pair,p,l,cord,hook}=d;
  hand(1,.38,()=>at(8,4,.02,()=>{
    pair(()=>{hook(leather,9,0,0,-4,39,-43,64);l(bone,2,-43,64,-55-14*t,0)});
    cord(brass,4,-55-14*t,0,44-10*t,0);p(bright,38-10*t,-7,60-10*t,0,38-10*t,7);
  },short?.67:.95));
}
function mace(d:Brush){
  const {gold,at,oval,cord,hook,gem}=d;
  cord(leather,9,-32,0,66,0);
  for(let j=0;j<6;j++)at(56,0,1.047*j,()=>hook(bright,12,0,0,19,4,28,0));
  oval(steel,57,0,16);gem(gold,57,0,10);
}
function comet(d:Brush,col:string){
  const {t,hook,halo}=d;
  hook(col,24,-10,0,17,24,32,-6+t*19);hook('#fff3b1',11,-6,0,8,12,23,0);halo(col,3,0,26);
}
function book(d:Brush,col:string){
  const {bone,pair,p,b,l}=d;
  p(col,-23,-28,22,-28,22,28,-23,28);
  pair(()=>{b(bone,-21,0,-18,25,22,25,17,0,-5,3);for(let i=0;i<3;i++)l('#886349',2,-8+i*8,6,-8+i*8,18)});
}
function chain(d:Brush,x:number,y:number,n:number,a:number){
  const {t,at,ring}=d;
  at(x,y,a,()=>{for(let i=0;i<n;i++)ring(i%2?steel:bright,3,i*11,6*Math.sin(.52*i+t),9,i%2?4:7)});
}

spirit('warrior','guard','bascinet','ochre cloak and round steel',19,(d,col,hand)=>{
  const {t,pair,hook}=d;
  shield(d,hand,col,'buckler');
  hand(1,.11,()=>blade(d));
  pair(()=>hook(col,13,-31,13,-54,28,-92,7+t*5));
});
spirit('magician','robe','cowl','blue spellbook and lantern staff',19,(d,col,hand)=>{
  const {t,ring,cord,fleck,gem,halo}=d;
  hand(-1,-.25,()=>book(d,col));
  hand(1,.07,()=>{cord(leather,7,-135,0,60,0);ring(brass,5,64,0,17);fleck(aether,64,0,11);halo(col,64,0,33)});
  for(let i=-1;i<=1;i++)gem(bright,-62+7*i*i,i*21,7,t);
});
spirit('rogue','stride','hood','reverse grips and trailing scarf',19,(d,_col,hand)=>{
  const {t,hook}=d;
  both(s=>hand(s,s*.3,()=>hook(bright,12,6,0,51,7,70,-3)));
  hook('#826453',17,-5,-15,-53,-48,-134,-18+t*29);hook('#b0a487',9,-29,-25,-78,-55,-109,-33+t*29);
});
spirit('berserker','hide','hair','twin cleavers and molten crest',21,(d,col,hand)=>{
  const {t,b,l,cord,hook}=d;
  both(s=>hand(s,.09*s,()=>{
    cord(leather,9,-28,0,56,0);b(steel,31,-5,76,-11,59,4,86,32,25,29,39,14);l(bright,4,32,27,60,32,78,30);
  }));
  for(let j=-1;j<=1;j++)hook(col,13,-13,9*j,-48,j*14,-80,j*12+11*t);
});
spirit('sorcerer','wrap','votive','rose orbits and rose crystal',20,(d,col,hand)=>{
  const {t,at,ring,cord,gem,halo}=d;
  ring(col,4,-23,0,72,52,.35*t);
  for(let j=0;j<5;j++)at(-23,0,j*1.257+t*.35,()=>gem('#ffb1e9',75,0,11,.7));
  hand(1,.17,()=>{cord('#703d61',8,-103,0,37,0);gem(col,50,0,25);halo('#ffa5e1',51,0,27)});
});
spirit('ranger','stride','veil','recurved bow and green fletching',19,(d,col,hand)=>{
  const {t,pair,hook}=d;
  quiver(d);bow(d,hand);
  pair(()=>hook(col,11,-6,17,-35,57,-79,48+10*t));
});
spirit('guardian','guard','greathelm','pale kite and flanged mace',20,(d,col,hand)=>{
  const {pair,hook}=d;
  shield(d,hand,col,'kite');hand(1,.22,()=>mace(d));
  pair(()=>hook(bright,13,-36,36,-58,73,-72,62));
});
spirit('summoner','robe','veil','two bound wisps and forked wand',20,(d,col,hand)=>{
  const {t,gold,at,pair,oval,cord,hook,fleck}=d;
  hand(1,.14,()=>{cord(ironDark,8,-126,0,39,0);pair(()=>hook(gold,9,34,0,65,28,81,8));fleck(col,62,0,10)});
  for(let j=0;j<2;j++)at(-50,-67,.6*t+j*3.14,()=>{oval(col,27,0,15);hook('#cec3ff',9,30,7,25,39,-8,34);fleck(aether,33,0,6)});
});
spirit('swashbuckler','vest','hat','feathered hat and basket hilt',20,(d,col,hand)=>{
  const {t,gold,ring,hook}=d;
  hand(1,.22,()=>{ring(gold,5,3,1,20,16,.11,-.45,3);blade(d,true)});
  hook(col,18,-21,15,-76,53,-103,48+t*23);
});
spirit('juggernaut','guard','greathelm','layered bulwark and iron knuckles',22,(d,col,hand)=>{
  const {oval,p}=d;
  shield(d,hand,col,'wall');
  hand(1,.11,()=>{oval(steel,5,3,24,26);for(let j=-1;j<=1;j++)p(bright,4,j*13-5,21,j*13-8,33,j*13+3,6,j*13+6)});
  for(let j=-1;j<=1;j++)p(steel,-16,17*j,-43,17*j-12,-79,22*j,-53,17*j+9);
});
spirit('pyromancer','robe','band','living flames and a black staff',20,(d,col,hand)=>{
  const {t,at,pair,cord}=d;
  pair(s=>{for(let j=0;j<3;j++)at(-31-j*15,28+16*j,3+.14*j+s*t*.13,()=>comet(d,j%2?col:'#ed5a24'))});
  hand(1,.1,()=>{cord(coal,8,-93,0,62,0);at(64,0,0,()=>comet(d,col),1.3)});
  hand(-1,-.3,()=>comet(d,'#f9612d'));
});
spirit('assassin','stride','veil','crescent knives and midnight silk',18,(d,col,hand)=>{
  const {t,pair,l,hook}=d;
  both(s=>hand(s,-.08*s,()=>{hook(steel,15,3,3,48,34,72,-14);l(bright,3,25,17,49,13,65,-5)}));
  pair(s=>{
    for(let j=0;j<2;j++)hook(j?col:'#476699',11,-16,11+j*12,-51,25+j*29,-122+j*22,55+j*15+t*23*s);
  });
});
spirit('necromancer','cloak','cowl','rib mantle and skull staff',20,(d,_col,hand)=>{
  const {bone,pair,e,oval,l,cord,hook,fleck}=d;
  for(let j=0;j<4;j++)pair(()=>hook(bone,8,-71+14*j,0,-85+14*j,32,-58+14*j,30));
  l(bone,6,-82,0,-18,0);
  hand(1,.1,()=>{
    cord('#706050',7,-123,0,54,0);oval(bone,58,0,18);pair(()=>{e(night,62,8,6);fleck('#98ce74',64,8,3)});
    for(let j=-1;j<=1;j++)l(bone,4,70,j*5,79,j*5);
  });
});
spirit('cleric','wrap','votive','sun disc and healing mace',20,(d,col,hand)=>{
  const {glow,ring,l,halo}=d;
  ring(glow,4,5,0,43);hand(1,.24,()=>mace(d));
  hand(-1,-.21,()=>{ring(col,7,0,0,21);l(glow,6,-13,0,13,0);l(glow,6,0,-13,0,13);halo(col,0,0,23)});
});
spirit('tamer','hide','hood','pelt collar and looping lash',21,(d,_col,hand)=>{
  const {t,bone,pair,l,cord,hook}=d;
  hand(1,.15,()=>{
    cord(leather,9,-35,0,21,0);l('#cd9355',6,19,0,79,26,49,78,-37,53,-5,16,74,45,123,27+35*t);
  });
  pair(()=>hook(bone,10,-23,32,-9,61,7,53));
});
spirit('breaker','mail','band','three wrought ribs and heavy hammer',21,(d,_col,hand)=>{
  const {p,l,cord}=d;
  for(let j=-1;j<=1;j++)p(steel,-59+j*17,-34,-41+j*17,-24,-39+j*17,26,-59+j*17,34,-50+j*17,0);
  hand(1,.32,()=>{cord(leather,10,-84,0,65,0);p(steel,39,-30,78,-30,83,32,37,32);l(bright,6,44,-21,73,-21);l(brass,8,43,7,78,7)});
});
spirit('vanguard','mail','visor','rail crest and red scutum',19,(d,col,hand)=>{
  const {t,gold,b,hook}=d;
  shield(d,hand,col,'legion');
  b('#ac4540',22,0,-9,-16,-94,-8,-119,20+15*t,-35,8);
  hook(gold,7,5,-2,-49,-11,-101,9+11*t);
  hand(1,.05,()=>blade(d));
});
spirit('blademaster','cloak','band','billowing mantle and long sabres',20,(d,col,hand)=>{
  const {l,hook}=d;
  both(s=>hand(s,s*.36,()=>{hook(bright,11,0,0,76,17,115,-18);l(brass,6,9,-10,11,12)}));
  l(col,6,-20,0,-64,-7,-104,3);
});
spirit('brawler','hide','band','bound fists and chain loops',20,(d,col,hand)=>{
  const {pair,oval}=d;
  both(s=>hand(s,.18*s,()=>{
      oval(col,12,0,28,25);
      for(let j=-1;j<=1;j++)oval('#a1523e',31,j*12,10,8);
      chain(d,-27,1,5,1.4);
    }));
  pair(()=>chain(d,-40,36,6,.82));
});
spirit('sentinel','guard','bascinet','spiked roundel and short spear',22,(d,col,hand)=>{
  const {pair,cord,hook,gem}=d;
  shield(d,hand,col,'star');
  pair(()=>{for(let j=0;j<3;j++)hook(steel,14,-29+j*13,48,-58+j*11,73,-54+j*14,88)});
  hand(1,.08,()=>{cord(steel,7,-129,0,62,0);gem(bright,82,0,35);gem(brass,75,0,13)});
});
spirit('lancer','mail','visor','three tines and a high quiver',20,(d,col,hand)=>{
  const {t,pair,cord,hook}=d;
  quiver(d);
  hand(1,.12,()=>{cord(steel,8,-131,0,79,0);pair(()=>hook(bright,8,57,0,63,22,105,19));hook(bright,11,65,0,90,2,130,0)});
  hook(col,12,4,-13,-25,-47,-80,-39+t*15);
});
spirit('trapper','vest','hat','short bow and knotted net',20,(d,_col,hand)=>{
  const {t,bone,at,p,l}=d;
  bow(d,hand,true);
  at(-39,-10,.35+.13*t,()=>{
    p(leather,-33,-26,23,-26,26,25,-31,27);
    for(let i=-2;i<=2;i++){l(bone,3,-30,10*i,20,10*i);l(bone,3,11*i,-23,11*i,21)}
  });
});
spirit('warlord','guard','visor','divided standard and side sword',20,(d,col,hand)=>{
  const {t,gold,glow,p,l,cord,gem}=d;
  hand(1,.2,()=>blade(d));
  hand(-1,-.22,()=>{
    cord(brass,7,-140,0,56,0);p('#9e3f30',39,1,24,62,-97,53,-41,28+t*11,-105,4);
    p(col,11,10,6,47,-35,28);l(gold,4,19,56,-75,51);gem(glow,55,0,10);
  });
});
spirit('skald','cloak','hair','twisted lyre and song trails',21,(d,col,hand)=>{
  const {t,bone,gold,pair,oval,l,hook}=d;
  hand(1,.28,()=>{
    pair(()=>{hook(brass,13,-25,0,2,57,42,22);oval(gold,32,24,6)});
    l(brass,6,25,-29,25,29);
    for(let j=-2;j<=2;j++)l(bone,2,-19+3*Math.abs(j),8*j,24,8*j+t*2);
  });
  for(let j=0;j<3;j++)hook(col,5,16,-40,-64,-116+j*12,-112,-63+j*11+14*t);
});
spirit('beguiler','cloak','mask','porcelain mask and split ribbons',19,(d,col,hand)=>{
  const {t,gold,pair,hook,gem}=d;
  both(s=>hand(s,.16*s,()=>hook(bright,9,8,0,34,10,57,-5)));
  pair(s=>{
    hook(col,13,5,21,-22,109,-114,74+s*28*t);
    gem(gold,-98,75+s*22*t,9,.3);
  });
  pair(()=>hook(gold,8,36,21,3,48,-45,16));
});
spirit('chronomancer','wrap','votive','running dial and glass baton',20,(d,col,hand)=>{
  const {t,glow,at,oval,ring,p,l,cord,fleck}=d;
  at(-49,-14,.58*t,()=>{
    oval('#365965',0,0,43);ring(brass,5,0,0,41);
    for(let i=0;i<12;i++)at(0,0,i*.524,()=>l(col,4,29,0,37,0));
    l(bright,4,5,-22,0,0,23,4);fleck(glow,0,0,5);
  });
  hand(1,.15,()=>{
    cord(steel,6,-98,0,46,0);p(col,35,-13,72,13,72,-13,35,13);l(brass,5,37,-14,37,14);l(brass,5,69,-14,69,14);
  });
});
spirit('ascetic','wrap','tonsure','votive beads and ringed staff',19,(d,_col,hand)=>{
  const {bone,gold,glow,at,oval,ring,cord,fleck}=d;
  ring(bone,3,10,0,48);
  for(let j=-4;j<=4;j++)at(-3,0,j*.32,()=>oval(leather,-44,0,6));
  hand(1,.18,()=>{cord(leather,6,-135,0,62,0);ring(gold,5,75,0,18);fleck(glow,75,0,7)});
});
spirit('hivecaller','robe','cowl','moth fans and long feelers',19,(d,col,hand)=>{
  const {t,bone,glow,at,pair,oval,b,cord,hook,fleck,gem}=d;
  pair(()=>at(-8,28,.32*t+.24,()=>{
    b('#a0a951',20,-12,39,68,19,93,-59,97,-42,34,-98,57,-108,12);
    b(col,16,-5,27,53,-12,78,-39,59,-26,9);oval('#616641',-1,49,14);fleck(bone,-3,49,7);
  }));
  pair(()=>{hook(col,5,15,14,61,59,92,30+14*t);fleck(glow,92,30+14*t,5)});
  hand(1,.25,()=>{cord(leather,7,-91,0,71,0);gem(glow,74,0,15)});
});
spirit('wallwright','mail','bascinet','stepped mantle and mason hammer',21,(d,col,hand)=>{
  const {p,l,cord}=d;
  for(let j=-1;j<=1;j++)p(steel,-21,j*27-10,-73,j*27-14,-83,j*27+10,-25,j*27+12);
  hand(1,.22,()=>{
    cord(leather,9,-108,0,51,0);p(col,34,-21,65,-23,69,33,35,33,39,4);l(ironDark,6,38,20,64,19);l(bright,4,40,-16,57,-16);
  });
});
spirit('matador','vest','band','sweeping red cape and fine point',19,(d,col,hand)=>{
  const {t,gold,pair,oval,b,l}=d;
  hand(1,.09,()=>blade(d,true));
  hand(-1,.2+.21*t,()=>{
    b('#8c263e',8,0,-26,76,-137,100,-94,58,-172,29,-92,1,-17,-13);
    b(col,1,0,-19,49,-131,86,-74,39,-136,28,-49,11);
    l(gold,4,-18,1,-84,9,-138,31);
  });
  pair(()=>oval(coal,3,24,12,7));
});
spirit('flagellant','robe','veil','corded scourge and pointed cowl',21,(d,_col,hand)=>{
  const {t,at,cord,hook}=d;
  hand(1,.15,()=>{
    cord(leather,8,-15,0,32,0);
    for(let j=0;j<3;j++)hook('#dda883',6,32,0,111,14+j*21,23+t*37,45+j*17);
  });
  for(let j=0;j<6;j++)at(-9,0,j*.58+1.57,()=>hook(brass,10,35,0,42,-7,58,0));
});
spirit('falconer','vest','hood','hawk on the gauntlet',18,(d,_col,hand)=>{
  const {t,bone,at,pair,oval,hook,fleck}=d;
  hand(-1,.14,()=>{
    oval(leather,1,0,17,24);
    at(15,6,.16*t,()=>{
      pair(()=>{hook('#8e5b3e',16,8,8,-11,36,-55,19+11*t);hook(bone,6,11,10,-16,25,-37,21)});
      for(let j=-1;j<=1;j++)hook('#533231',11,-6,j*7,-42,j*10,-75,j*13);
      oval('#a16d41',0,0,35,16);oval(bone,24,0,18,16);hook(brass,9,36,0,56,1,52,9);
      pair(()=>fleck(night,31,11,4));
    });
  });
  hook(brass,10,14,22,-17,65,-82,55+t*21);
});
spirit('sharper','stride','hat','fanned cards and hidden knife',20,(d,_col,hand)=>{
  const {t,bone,at,p,hook,gem}=d;
  hand(1,.11,()=>hook(bright,8,4,0,29,3,60,-3));
  hand(-1,.2,()=>{for(let i=-1;i<=1;i++)at(2,0,i*(.7+.17*t),()=>{
    p(bone,0,-12,41,-12,41,12,0,12);gem(i?'#b54044':coal,27,0,7);
  })});
});
spirit('firebrand','wrap','hair','ember brands and smoking palms',20,(d,col,hand)=>{
  const {t,glow,at,pair,ring,hook,gem}=d;
  ring(col,5,-25,0,59,44,.21*t);
  both(s=>hand(s,-.09*s,()=>{for(let j=-1;j<=1;j++)at(4,0,j*.48,()=>comet(d,j?col:'#ffbe53'),j?.91:1.48)}));
  pair(s=>{
    hook('#74353b',16,-34,19,-79,79,-142,35+t*16*s);hook(col,8,-38,26,-72,60,-97,27);
    gem(glow,-34,29,9);
  });
});
spirit('runeweaver','robe','votive','threaded rune stones and grimoire',20,(d,col,hand)=>{
  const {t,at,ring,l,cord,fleck,gem}=d;
  hand(1,.34,()=>book(d,col));
  for(let j=0;j<5;j++)at(0,0,j*.63+1.45+.22*t,()=>{
    ring(col,3,0,0,80,80,0,-.32,.32);gem('#4655a2',78,0,16,.77);l(bright,3,72,-3,78,5,84,-3);
  });
  hand(-1,.16,()=>{cord(steel,6,-66,0,34,0);fleck(aether,38,0,10)});
});
spirit('resonator','wrap','cowl','fork of bells and sound arcs',20,(d,col,hand)=>{
  const {t,gold,pair,e,oval,ring,cord,hook}=d;
  hand(1,.27,()=>{
    cord('#456866',8,-111,0,68,0);
    pair(()=>{hook(brass,12,19,0,44,39,89,18);oval(gold,74,21,12,9);e(leather,83,19,4)});
    ring(aether,3,63,0,44+7*t,36,0,-1.22,1.22);
  });
  for(let i=0;i<3;i++)ring(col,5,-27,0,34+14*i,37+15*i,.07*t,1.96,4.32);
});
spirit('spellblade','mail','votive','gilded runes and luminous blade',19,(d,col,hand)=>{
  const {t,glow,ring,l,gem,halo}=d;
  hand(1,.13,()=>{
    blade(d);l(aether,4,32,0,99,0);
    for(let j=0;j<3;j++)gem(glow,31+j*23,-14,5,t);
  });
  hand(-1,-.18,()=>{ring(aether,4,5,0,26);gem(col,5,0,16,.71*t);halo(aether,9,0,21)});
});
spirit('cryomancer','cloak','cowl','ice mantle and crystal staff',20,(d,col,hand)=>{
  const {t,at,pair,l,cord,gem}=d;
  pair(()=>{for(let i=0;i<3;i++)gem(i?col:bright,-25-i*21,36+i*11,35-i*5,-.53)});
  hand(1,.21,()=>{cord(steel,7,-118,0,52,0);gem(col,57,0,32);gem('#ecffff',62,0,16)});
  hand(-1,0,()=>{for(let j=0;j<3;j++)at(7,0,j*1.047+t,()=>l(aether,4,-18,0,18,0))});
});
spirit('apothecary','vest','cowl','herbal satchel and glass flask',19,(d,col,hand)=>{
  const {t,glow,at,oval,ring,p,hook,fleck}=d;
  at(-37,0,.16,()=>{
    p(leather,-32,-37,22,-33,20,36,-36,33);
    for(let j=-1;j<=1;j++){oval('#43333c',-14,j*22,14,10);fleck([aether,col,'#e79778'][j+1],-14,j*22,8)}
  });
  hand(1,.11,()=>{oval('#72b689',21,0,22);ring(aether,4,21,0,19);oval(leather,37,0,9);fleck(glow,16,6,6)});
  hand(-1,.2,()=>{for(let j=-1;j<=1;j++)hook(col,13,2,0,26,28*j,49,21*j+8*t)});
});
// Unclaimed shapes deliberately reveal neither a class implement nor a dye.
function veiled(d:Brush){
  const {t,at,pair,oval,b,hook,fleck}=d;
  pair(s=>{
    for(let j=0;j<3;j++)hook(j%2?night:'#595875',23,5,17*j,-64,22*j,-123+j*12,28*j+28*t*s);
    hook('#9195ba',6,16,21,-47,72,-115,39+23*t*s);
  });
  at(14,0,t*.12,()=>{
    b('#575473',-92,0,11,-55,52,-26,52,26,11,55);
    oval(night,23,0,24,29);pair(()=>{fleck(aether,33,11,4);hook('#777491',11,36,24,10,49,-42,17)});
  });
}
study('apparition_unknown','Spirit','unclaimed shape','unmarked veil and pale glints',19,veiled);
