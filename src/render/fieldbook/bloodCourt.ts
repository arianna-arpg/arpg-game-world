import {study} from './passTwenty';
import type {Brush} from './portraitInk';

const red='#ab2e48',wine='#641c36',velvet='#47263d',chalk='#eed3c4',ash='#372433',moon='#f86b65';
function vampire(d:Brush,role:'court'|'starved'|'hunt'|'lady'|'clergy'){
  const {t,at,pair,b,p,hook,e,oval,l,cord,gem,fleck,bone,gold}=d;
  const clergy=role==='clergy',hunt=role==='hunt',lady=role==='lady',starved=role==='starved';
  const cloth=clergy?red:hunt?'#3d344e':starved?'#c69189':wine;
  pair(s=>{
    const x=(hunt?102:starved?81:59)+(hunt?20:13)*s*t,y=(lady?77:62)+s*7;
    cord(ash,16,-14,21,-62,30,-83+13*s*t,28);
    cord(cloth,lady?21:15,6,30,-6,y+7,x,y);
    oval(chalk,x,y,12,9);
    if(starved||hunt)for(let i=-1;i<=1;i++)hook(bone,5,x+3,y+i*6,x+28,y+i*12,x+36,y+i*11-4);
    else l(lady?gold:ash,6,x-13,y-10,x-13,y+10);
  });
  if(starved){
    oval('#b77d76',-18,0,57,35);
    for(let i=0;i<4;i++)pair(()=>hook('#eab4a1',8,-55+16*i,1,-45+16*i,29,-28+16*i,32));
    for(let j=0;j<6;j++)e('#865056',-59+j*11,0,4);
  }else{
    const tail=lady?121:hunt?90:99;
    b(cloth,27,-43,-64,-42,-tail,-17,-tail,28,12,52,40,21);
    pair(()=>{
      if(lady){
        b(velvet,28,6,-66,32,-124,73,-95,3,-56,-4);
        hook(red,14,11,24,-55,20,-120,67);
        hook('#e5ae72',4,7,19,-61,23,-116,60);
      }else if(hunt){
        p(ash,32,33,-21,49,-127,48+9*t,-84,14,-109,3);
        hook('#736078',7,3,29,-56,41,-110,39+10*t);
      }else{
        hook(clergy?gold:'#c58679',7,11,34,-45,32,-tail+11,19);
      }
      p(clergy?wine:velvet,32,7,5,53,-51,61,-8,30);
    });
    if(clergy)l('#eeaf66',7,-93,0,12,0);
    else if(!lady&&!hunt)hook(chalk,16,11,1,-36,7,-68,0);
  }
  at(hunt?58:43,0,.09*t,()=>{
    pair(()=>p(chalk,0,16,-23,46,18,26));
    b(starved?'#d7a397':chalk,-37,-22,14,-36,44,-18,50,0,41,20,-26,31);
    if(!starved){
      b(ash,-49,0,-31,-48,21,-32,6,-20,21,0,6,21,21,33,-23,44);
      if(hunt)pair(()=>{hook('#68526a',13,3,21,-32,46,-77,21);hook('#9585a0',6,-16,4,-37,4,-64,16)});
      if(!clergy)pair(()=>hook('#7a5267',6,-35,9,-26,31,-2,27));
    }
    pair(()=>{
      e('#822138',25,14,8,6,-.3);e(moon,28,14,4);e('#ffeac1',29,13,1.9);
      p(bone,38,6,57,11+3*t,37,15);
      if(lady){
        hook(ash,19,-13,28,-29,65,-93,57+9*t);
        fleck(gold,0,32,6);
      }
    });
    e(wine,42,0,5,8);
    if(starved)hook(red,5,41,4,49,20,36,29+t*6);
    if(lady){l(gold,4,-1,-33,-33,0,-1,33);oval(gold,-19,0,13);fleck('#ed385c',-18,0,10)}
    if(clergy){
      p(red,7,-27,-29,-32,-79,-16,-62,0,-79,16,-29,32,7,27);
      l(gold,5,5,-26,1,0,5,26);gem(gold,-34,0,20);
      gem(wine,-34,0,13);
    }
  });
  if(clergy)at(59-13*t,-55,.12*t,()=>{
    cord('#875032',7,-108,0,32,0);oval(chalk,0,0,9,10);oval(gold,35,0,17);fleck(wine,36,0,13);
  });
}
function thrall(d:Brush){vampire(d,'court')}
function lady(d:Brush){vampire(d,'lady')}
function feeding(d:Brush){vampire(d,'starved')}
function hunter(d:Brush){vampire(d,'hunt')}
function cardinal(d:Brush){vampire(d,'clergy')}
function wolf(d:Brush){
  const {t,pair,b,p,oval,hook,cord,fleck,dark,bone}=d;
  const fur='#886051',ruff='#ba8960';
  hook(fur,19,-47,0,-125,-29,-139,23+27*t);
  oval('#664744',-28,0,58,34);
  pair(s=>{
    const x=65+20*t*s;
    cord(fur,20,-29,11,-67,47,-88+t*14*s,49);
    cord(fur,28,4,34,-26,85,x,79);
    oval(ruff,x,79,19,16);
    for(let j=-1;j<=1;j++)hook(bone,8,x+10,78+j*9,x+36,77+12*j,x+40,69+12*j);
    for(let j=0;j<4;j++)hook(j%2?fur:ruff,24,29,9+j*11,-36,4+j*15,-63+j*5,9+j*19);
    p('#624141',53,17,2,49,16,9);
    p('#ca8771',45,20,12,41,24,14);
  });
  b(fur,3,-6,32,-41,65,-28,80,-12,109,-10,106,14,73,19,39,35,3,18);
  pair(()=>{hook(ruff,14,86,10,58,27,38,25);fleck('#fbbc44',58,16,6);p(bone,82,10,96,20,99,9)});
  hook('#a67a5e',11,56,1,38,-2,16,1);
  oval(dark,101,0,12,13);
}
function bat(d:Brush){
  const {t,pair,at,p,hook,cord,oval,fleck,bone}=d;
  pair(()=>at(0,9,.19*t,()=>{
    p(red,32,0,52,73,9,134,-7,93,-53,85,-44,62,-91,36,-56,14,-68,0);
    cord('#db5b5d',7,21,0,51,71,9,133);
    for(const [x,y] of [[-51,84],[-90,36],[-65,0]])hook('#ed8781',6,48,68,6,59,x,y);
  },1,1-.25*t));
  oval(wine,-5,0,60,22);
  pair(()=>p(red,62,13,18,49,27,7));
  oval('#a62e40',47,0,29,26);
  pair(()=>{fleck('#ffe885',57,14,5);p(bone,67,5,84,10,64,15)});
}
study('vampire_thrall','Nightkin','house thrall','a sharp hairline and ivory lapels',19,thrall);
study('vampire_countess','Nightkin','countess','garnet hair clasp, earrings and a split velvet train',24,lady);
study('werewolf','Nightkin','wolf in mid rake','a raised hackle, long muzzle and heavy clawed hands',26,wolf);
study('crimson_bat','Nightkin','blood bat','crimson membrane stretched over finger bones',13,bat);
study('feeding_thrall','Nightkin','starved thrall','exposed spine, bare scalp and stained chin',18,feeding);
study('night_hunter','Nightkin','night hunter','slate hunting coat and outstretched talons',20,hunter);
study('blood_cardinal','Nightkin','cardinal','a divided mitre and garnet staff',22,cardinal);
