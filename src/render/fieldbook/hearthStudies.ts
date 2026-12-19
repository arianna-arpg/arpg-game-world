import {study} from './passEleven';
import type {Brush} from './portraitInk';

const strap='#69402f',copper='#b97040',cream='#ffebc0',slate='#54647c',steel='#98a2ae',pine='#366666',red='#ac4734',wax='#dc5436';
const peach='#efb284',mahogany='#a76547',tan='#cb895a',grey='#968a7a',flax='#dcac61',nut='#55312b',russet='#973f23';
type Gear=(d:Brush)=>void;
type Guest={cloth:string;trim:string;skin:string;hair:string;style:string;girth:number;coat:number;back?:Gear;lift?:Gear;rest?:Gear};
// The inn rotates names within a trade. A visible face, an open collar and
// the little turquoise buckle are shared with the town's other friendly folk.
function guest(o:Guest){
  return (d:Brush)=>{
    const {t,at,pair,dark,bone,gold,tint,shade,oval,e,l,cord,hook,b,p,fleck}=d;
    const {skin,hair,style,girth:w,coat:u,cloth,trim}=o;
    pair(s=>{
      oval(strap,-u+5-8*s*t,21,23,13,-.28);
      oval(shade(cloth),-u+20,18,30,17);
    });
    b(cloth,-u,-w,-8,-w-4,32,-23,32,23,-8,w+4,-u,w,-u-9,0);
    pair(()=>{
      l(trim,5,-u+1,6,-u+3,w-8,-16,w-7);
      hook(shade(cloth),10,9,17,-25,21,-u+1,14);
    });
    l(strap,9,-39,-w+4,-33,0,-40,w);
    fleck(gold,-37,17,6);
    pair(s=>{
      const x=32+s*13*t,y=w+19;
      cord(shade(cloth,.23),23,-18,w-4,4,y+6,x,y);
      oval(cloth,-10,w,22,18,.38);
      hook(trim,7,-29,w,0,w+25,10,w+6);
      at(x,y,s*t*.14,()=>{
        l(trim,6,-10,-11,-9,11);oval(skin,5,0,13,11);
        if(s<0&&o.lift)o.lift(d);
        if(s>0&&o.rest)o.rest(d);
      });
    });
    pair(()=>p(trim,-20,8,5,4,10,36,-17,27,-29,12));
    fleck('#72e1cc',-12,-32,7);
    if(o.back)o.back(d);
    at(23+2*t,0,.13*t,()=>{
      pair(()=>oval(skin,8,27,9,6));
      oval(skin,5,0,32,29);
      pair(()=>{
        e('#ffe3b7',23,12,5.8,6.4);e(dark,23,12,4.3,4.9);e(cream,24,10,1.6);l(hair,2.4,16,8,13,13,15,16);
      });
      l('#834333',2,31,-5,34,0,31,5);
      b(hair,9,-31,-29,-39,-42,-6,-32,26,11,34,9,9,19,-9);
      hook(tint(hair),8,-20,-24,-39,0,-22,19);
      if(style==='felt'){
        oval('#a7753f',-24,0,29,47);oval('#cd9d5c',-27,0,22,31);
        l(strap,6,-11,-22,0,0,-11,23);
        hook(bone,9,-12,-18,-29,-44,-59,-37);
      }else if(style==='veil'){
        b(bone,-57,2,-74,-23,8,-34,17,-20,-5,0,16,24,7,35,-71,26);
        l(trim,6,16,-24,-22,-7,3,16,16,21);
      }else if(style==='curl'||style==='bun'){
        if(style==='bun')oval(hair,-39,6,19);
        for(let j=-2;j<=2;j++)oval(hair,-8-3*j*j,14*j,13,10);
        if(style==='bun')l(trim,7,5,-27,-20,0,7,27);
        else{pair(()=>{d.ring(strap,3,20,12,9);e('#fdf1da',17,9,3)});l(strap,2,19,-4,19,4)}
      }else if(style==='plait'){
        for(let j=0;j<6;j++)oval(hair,-30-10*j,15+j*3+4*(j%2)+t*j*2,9-j*.54,8);
        l(red,6,-74,26+8*t,-79,36+8*t);
        l(trim,7,10,-26,-2,0,10,26);
      }else if(style==='silk'){
        oval(cloth,-21,-6,31,38,-.6);
        l(trim,7,-4,-34,8,2,-1,28);
        hook(gold,12,-15,-18,-22,-57,-59,-56+5*t);
      }else if(style==='beard'||style==='scar'){
        pair(()=>hook(hair,14,2,24,30,35,41,10));
        if(style==='scar')l('#94583f',2,12,-18,30,-14);
        else{pair(()=>hook(hair,7,28,1,29,18,40,13));oval(cloth,-15,0,25,30);l(trim,5,1,-25,9,0,1,25)}
      }else if(style==='braid'){
        for(let j=-2;j<=2;j++)oval(hair,-23+j*j*3,12*j,12,11);
        l(trim,5,-16,-27,-3,-8,-9,32);
      }else{
        oval(cloth,-18,1,28,31);l(trim,6,-5,-29,9,0,-4,28);
        fleck(gold,-3,19,6);
      }
    });
  }
}
function rope(d:Brush){
  const {oval,ring}=d;
  oval(strap,-56,2,22,37);for(let i=0;i<3;i++)ring(flax,4,-57+i*4,0,17-i*2,29-i*3);
}
function crook(d:Brush){
  const {ring,cord}=d;
  cord(copper,7,-100,0,53,0);ring(copper,7,53,16,16,16,0,-1.6,2.73);
}
function kettle(d:Brush){
  const {gold,oval,ring,p,hook,fleck}=d;
  ring(strap,6,-49,-28,21);hook(copper,12,-63,16,-80,23,-86,41);
  oval(copper,-51,0,30,29);oval(gold,-51,0,21);fleck(strap,-51,0,7);
  p(steel,-47,15,-33,9,-29,18,-41,25);
}
function mallet(d:Brush){
  const {p,l,cord}=d;
  cord(copper,6,-18,3,32,3);p(steel,22,-17,40,-17,38,21,21,21);l(cream,3,25,-13,36,-13);
}
function beads(d:Brush){
  const {gold,at,ring,fleck,gem}=d;
  ring(strap,2,14,8,19);
  for(let j=0;j<=8;j++)at(14,8,j*.68,()=>fleck(j%2?pine:gold,19,0,4));
  gem(gold,33,2,8);
}
function waystaff(d:Brush){
  const {t,gold,ring,l,cord,gem}=d;
  cord(strap,7,-126,0,45,0);ring(gold,5,50,0,17);gem('#61bdb3',52,0,12);l(cream,5,20,3,1,21,-14,18+6*t);
}
function writs(d:Brush){
  const {bone,at,p,l,fleck}=d;
  p(strap,-31,-31,-75,-29,-82,22,-28,30);
  for(let j=-1;j<=1;j++)at(-57,j*16,.11*j,()=>{
    p(bone,-19,-7,21,-7,21,7,-19,7);l(copper,4,0,-7,0,7);fleck(wax,1,0,4);
  });
}
function mug(d:Brush){
  const {oval,ring}=d;
  ring(copper,4,-3,0,12);oval(strap,16,0,21);ring(flax,4,16,0,18);
  oval('#cd7e28',17,0,15);for(let i=-1;i<=1;i++)oval(cream,14+i,9*i,7);
}
function helm(d:Brush){
  const {gold,oval,l}=d;
  oval(slate,-50,-3,30,36);oval(steel,-55,-5,23,29);
  l(gold,5,-34,-31,-29,-3,-37,24);l(slate,6,-79,0,-29,0);
}
function dice(d:Brush){
  const {t,dark,bone,at,e,p}=d;
  for(let i=0;i<2;i++)at(13+17*i,4-12*i,t*.39-.23+i,()=>{
    p(bone,-10,-10,10,-10,10,10,-10,10);
    for(let j=-1;j<=1;j++)e(dark,j*5,j*5,2.2);
    if(i){e(dark,-5,5,2);e(dark,5,-5,2)}
  });
}
function folio(d:Brush){
  const {pair,b,l}=d;
  pair(()=>{
    b(cream,-19,0,-25,32,27,28,23,0);l(strap,3,-23,1,22,1);
    for(let i=0;i<4;i++)l('#a58970',2,-10+i*7,5,-12+i*7,20);
  });
}
function quill(d:Brush){
  const {t,l,hook}=d;
  hook(cream,17,-1,0,-22,35,-60,27+5*t);l(strap,2,16,-8,0,0,-35,23);
}
function roll(d:Brush){
  const {p,l,cord}=d;
  p(strap,-38,-32,-74,-29,-74,33,-38,31);cord('#af5831',28,-66,-36,-66,39);
  for(const s of [-1,1])l(flax,6,-83,s*26,-54,s*26);
  p('#578982',-44,-4,-73,-6,-74,14,-43,13);
}
function purse(d:Brush){
  const {gold,oval,l,fleck}=d;
  oval(copper,21,0,22,17);l(strap,6,6,-13,4,14);fleck(gold,26,1,8);
}
function linen(d:Brush){
  const {oval,ring,cord}=d;
  oval(copper,15,0,24,25);
  for(let i=-1;i<=1;i++)cord(i?cream:'#93bbad',12,-1,i*12,27,i*12);
  ring(strap,4,5,0,13,24);
}
function cane(d:Brush){
  const {cord}=d;
  cord(strap,7,-92,0,33,0);cord(copper,9,31,-5,42,3,39,14);
}
function medal(d:Brush){
  const {gold,p,fleck,gem}=d;
  p(red,-61,-25,-33,-29,-28,-8,-59,-1);fleck(gold,-46,-10,11);gem(cream,-46,-10,6);
}
study('folk_inn_common_drover','Upright','drover','felt hat and cattle rope',18,guest({cloth:'#97603e',trim:flax,skin:tan,hair:nut,style:'felt',girth:39,coat:71,back:rope,rest:crook}));
study('folk_inn_common_tinker','Upright','tinker','patched kettle and round spectacles',17,guest({cloth:'#5e7876',trim:copper,skin:peach,hair:russet,style:'curl',girth:40,coat:64,back:kettle,lift:mallet}));
study('folk_inn_common_pilgrim','Upright','pilgrim','waypoint staff and prayer beads',18,guest({cloth:'#75698b',trim:cream,skin:mahogany,hair:grey,style:'veil',girth:33,coat:92,lift:beads,rest:waystaff}));
study('folk_inn_common_courier','Upright','courier','three sealed writs and flying plait',17,guest({cloth:'#487b95',trim:flax,skin:peach,hair:russet,style:'plait',girth:30,coat:59,back:writs}));
study('folk_inn_common_warden','Upright','off-duty warden','stowed helmet and foaming mug',19,guest({cloth:'#874734',trim:flax,skin:mahogany,hair:nut,style:'braid',girth:45,coat:66,back:helm,lift:mug}));
study('folk_inn_common_gambler','Upright','gambler','feathered cap and ivory dice',17,guest({cloth:'#7f4265',trim:flax,skin:tan,hair:nut,style:'silk',girth:35,coat:59,lift:dice,rest:purse}));
study('folk_inn_rooms_scholar','Upright','rune scholar','open folio and quill',17,guest({cloth:slate,trim:cream,skin:tan,hair:grey,style:'curl',girth:31,coat:95,lift:folio,rest:quill}));
study('folk_inn_rooms_merchant','Upright','traveling merchant','cloth roll and gold purse',18,guest({cloth:'#b27331',trim:cream,skin:mahogany,hair:nut,style:'beard',girth:43,coat:78,back:roll,rest:purse}));
study('folk_inn_rooms_midwife','Upright','midwife','braided bun and linen basket',17,guest({cloth:pine,trim:cream,skin:peach,hair:grey,style:'bun',girth:38,coat:80,rest:linen}));
study('folk_inn_rooms_veteran','Upright','veteran','campaign medal and walking stick',19,guest({cloth:'#626857',trim:flax,skin:tan,hair:grey,style:'scar',girth:44,coat:70,back:medal,rest:cane}));
