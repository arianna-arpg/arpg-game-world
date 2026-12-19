import {study} from './passTwelve';
import type {Brush} from './portraitInk';

const oak='#90603d',pine='#bf8c55',board='#693f30',iron='#504454',pewter='#9692a0',brass='#b87a38',rope='#efd08a',hemp='#b9894b',wet='#486a6a',foam='#c2e7da',frost='#addcea',pitch='#392f40',ivory='#f7e8cb';
function box(d:Brush,col:string,x:number,y:number,w:number,h:number,r=5){
  d.p(col,x-w+r,y-h,x+w-r,y-h,x+w,y-h+r,x+w,y+h-r,x+w-r,y+h,x-w+r,y+h,x-w,y+h-r,x-w,y-h+r);
}
function knot(d:Brush,x:number,y:number){
  const {t,at,pair,oval,ring,hook}=d;
  at(x,y,t*.17,()=>{
    pair(()=>{ring(hemp,6,8,9,13,7,.57);hook(rope,7,-3,1,-18,9,-25,23+7*t)});
    oval(rope,0,0,9);
  });
}
// Coffer lids slide back on their hinge. Preserve the outline at rest.
function chest(d:Brush,n:0|2|3){
  const {t,gold,at,tint,shade,e,oval,ring,p,l,hook,fleck,gem,halo}=d;
  const sky=n===3,steel=n===2;
  const base=sky?ivory:steel?iron:oak,band=n===0?iron:steel?pewter:brass;
  const w=steel?81:72,h=sky?44:51;
  const y=-6-9*t;
  for(const s of [-1,1])ring(band,7,w*s,0,11,19);
  box(d,shade(base),0,6,w+2,h+1,9);
  box(d,board,0,4,w-4,h-7);
  for(let i=-2;i<=2;i++)oval(i%2?gold:rope,i*22,37,13,8);
  at(0,y,0,()=>{
    box(d,base,0,0,w,h,9);
    if(!sky)for(let j=-1;j<=1;j++){
      l(shade(base),3,-w+5,j*24,w-5,j*24);
      l(tint(base),2,-w+5,j*24+4,w-5,j*24+4);
    }
    for(const s of [-1,1]){
      box(d,band,s*(w-20),0,8,h+1,3);
      for(const j of [-1,1])fleck(steel?ivory:gold,s*(w-20),j*(h-9),4);
      if(sky){
        for(const z of [-1,1])p(band,s*w,z*(h-24),s*(w-25),z*h,s*(w-8),z*h,s*w,z*(h-8));
      }
    }
    if(steel){
      box(d,iron,0,0,34,25,7);
      for(const s of [-1,1])for(const x of [-72,72,-36,36])fleck(pewter,x,s*34,5);
      for(let i=-1;i<=1;i++)l(i===0?gold:'#df7445',8,-20+i*16,11,-7+i*16,-12);
    }else if(sky){
      const wind=6*t;
      for(const s of [-1,1])at(s*20,0,0,()=>{
        for(let j=-1;j<=1;j++)hook(gold,15,14,j*12,51,16*j,88-Math.abs(j)*13,26*j-11+wind);
      },s,1);
      gem(brass,0,0,37,1.57);gem('#6793b2',0,0,25,1.57);halo(frost,1,0,21+t*8);
    }else{
      oval('#dca04f',0,-4,30,16,-.24);
      for(let i=-1;i<=1;i++)hook(ivory,6,13*i-5,-14,14*i+3,-8,12*i+4,4);
    }
    if(!sky){
      box(d,brass,0,h-4,14,12,3);e(iron,0,h-7,5);l(iron,4,0,h-5,0,h+2);
    }
  });
}
// The reliquary tapers toward the foot, like its burial chamber.
function reliquary(d:Brush){
  const {t,bone,gold,at,pair,e,oval,p,l,cord,fleck,gem}=d;
  const lid=(col:string)=>p(col,-91,-30,-40,-53,81,-34,88,-24,88,24,81,34,-40,53,-91,30);
  pair(()=>{
    for(const x of [-40,49]){
      const y=x<0?46:36;
      cord(brass,6,x-13,y-6,x-14,y+17,x+14,y+17,x+13,y-5);
      l(bone,6,x-9,y+16,x+9,y+16);
    }
  });
  at(0,8,0,()=>lid(pitch));
  at(0,-4-10*t,0,()=>{
    lid(brass);
    at(0,0,0,()=>lid(board),.93,.88);
    pair(()=>l(oak,6,-78,12,-40,24,75,14));
    for(const x of [-52,46]){
      const h=x<0?47:39;
      box(d,brass,x,0,8,h,3);
      for(const s of [-1,1])fleck(gold,x,s*(h-7),4);
    }
    box(d,brass,-9,39,12,14,4);
    e(pitch,-9,42,4);l(pitch,4,-9,42,-9,49);
    gem(brass,-9,-2,38);oval(bone,-9,-7,19,17);
    box(d,bone,-9,9,12,10,3);
    for(const s of [-1,1])e(iron,-9+s*8,-4,5,6);
    for(let i=-1;i<=1;i++)l(iron,2,-9+i*5,14,-9+i*5,18);
  });
}
function hamper(d:Brush){
  const {t,at,oval,ring,l,cord,hook}=d;
  oval(oak,0,9,71,51);oval(hemp,0,0,73,53);
  for(let j=-3;j<=3;j++){
    const w=64-j*j*2;
    l(rope,6,-w,11*j,0,15*j,w,11*j);
    for(let i=-4;i<=4;i++)if((j+i)%2===0&&Math.abs(i*13)<w)
      l(pine,8,i*13-2,j*12-6,i*13+1,j*12+6);
  }
  ring(board,7,0,0,71,50);ring(rope,4,0,0,67,46);
  for(const s of [-1,1])at(s*64,0,0,()=>{
    hook('#7c893e',17,1,8,25,5,35,-16+t*9);
    ring(oak,6,0,0,17,23);
  },s,1);
  cord(oak,10,-64,2,-33,-37-18*t,39,-37-18*t,64,2);
}
function bundle(d:Brush){
  const {t,pair,p,b,cord,hook,fleck}=d;
  const pulse=4*t;
  b('#c69861',-79,-50,-57,-55,14,-44,81,-56,68,1,82,57,11,46,-83,57,-71,8);
  pair(()=>{
    p('#ebc68a',-70,43,-54,10,-23,11,-4,4);
    hook('#8d5c44',11,28,16,63,13,74,46);
    cord(board,6,-73,44,0,pulse,71,-46);
    cord(rope,4,-73,44,0,pulse,71,-46);

  });
  cord(hemp,7,-36,50,-39,4,-34,-50);
  cord(hemp,7,37,50,35,4,36,-50);
  knot(d,1,pulse);
  p('#e6c698',31,8,54,12,49,37,27,33);fleck('#b4442c',38,14,5);
}
function sled(d:Brush){
  const {t,pair,b,l,cord,hook}=d;
  pair(s=>{
    cord('#556581',9,-109,52,61,52,95,66,109,45);
    hook(ivory,9,-107,48,-126,57,-132,46);
    l(frost,5,-99,49,87,49,99,53);
    cord(rope,4,99,52,137+11*t,34+4*t*s,153+12*t,0);
    for(let j=-1;j<=1;j++)cord('#978674',9,j*56,60,j*56,0);
  });
  box(d,'#6991a7',-8,0,73,38);
  for(const x of [-54,30]){cord(rope,6,x,-39,x,39);knot(d,x,3)}
  pair(()=>{b(ivory,-84,36,-85,2,-77,16,-58,12,-67,33,-51,38);hook(ivory,14,57,36,33,35,29,18)});
  l(frost,5,-49,-31,28,30);l(frost,5,-49,31,28,-30);
}
function cargo(d:Brush){
  const {t,pair,oval,ring,l,cord,hook,fleck}=d;
  box(d,wet,0,0,64,60);
  for(let j=-2;j<=2;j++)l('#77988a',18,-52,j*20,52,j*20);
  pair(()=>{
    cord(wet,12,-59,55,59,55);
    cord(wet,10,-54,49,55,-51);
    for(const s of [-1,1])fleck(brass,s*55,51,4);
    hook('#7b995e',11,33,58,64,85,88,64+13*t);
  });
  for(const x of [-58,58])cord(wet,10,x,-53,x,54);
  for(let j=0;j<4;j++)oval(foam,-52+j*9,47-(j%2)*6,7,6);
  ring(foam,4,-4,9,74+4*t,61+4*t,-.15,1.4,2.94);
  ring(foam,3,20,-12,61-3*t,56-4*t,-.22,4.1,5.83);
}
function cask(d:Brush){
  const {t,oval,ring,b,l,fleck}=d;
  oval(board,0,6,63);oval(iron,0,1,64);oval(oak,0,-5,57);
  for(let i=-2;i<=2;i++)l(board,4,-52+4*i*i,i*16-5,51-4*i*i,i*16-5);
  ring(brass,5,0,-4,51);ring(pewter,4,0,-4,61);
  oval(pitch,22,4,18);oval(board,27,7,11);
  b(pitch,7,-5,44,-11,40,21,61,17,74,22,61,41,86,49,64+t*10,69,33,56,34,38,14,50,-9,29);
  l('#7d6a75',4,32,6,31,23,62,42+t*6);
  fleck('#a49a64',24,27,6+3*t);oval(pitch,27+t*5,57,9,6);
}
function ore(d:Brush){
  const {t,at,pair,tint,oval,p,l,halo}=d;
  for(const x of [-45,45])pair(()=>{oval(iron,x,53,17,13);oval(pewter,x,54,10,7)});
  box(d,iron,0,0,74,48,14);box(d,pitch,0,0,63,38,9);
  for(const [x,y,r,col] of [[-47,-3,16,pewter],[-22,13,19,pine],[26,19,19,pewter],[45,-6,17,pine],[6,-11,26,'#85b4c9'],[-18,-21,17,pewter]] as const){
    at(x,y,.09*t,()=>{
      p(col,-r,1,-r*.43,-r*.92,r,-r*.52,r*.75,r*.5,0,r);
      p(tint(col),-r,1,-r*.43,-r*.92,r,-r*.52,3,0);
    });
  }
  pair(()=>l(brass,6,-59,42,60,42));halo(frost,6,-19,20+8*t);
}
function jars(d:Brush){
  const {t,bone,gold,at,pair,e,oval,ring,b,l,cord,hook,gem,halo}=d;
  for(const x of [-78,78])cord(board,11,x,-46,x,46);
  pair(()=>cord(brass,12,-85,30,85,30));
  for(const i of [-1,1,0])at(i*61,0,i*.08*t,()=>{
    const col=i===1?'#6490a1':i===0?bone:'#c4824e';
    b(col,-19,-41,18,-41,21,-15,35,0,25,43,-22,43,-36,0,-15,-17);
    ring(brass,4,0,10,25,11);l(brass,6,-18,33,18,33);
    oval(col,0,-18,19,20);gem(gold,-4,-18,6);
    for(const sign of [-1,1])e(pitch,sign*8,-16,3.5,4);
    if(i)hook(col,10,0,-11,5,-4,3,3);
    else l(brass,6,-14,-30,0,-37,14,-30);
  },i?.84:1);
  halo(gold,0,0,25+11*t);
}

study('provision_trunk','Fixture','provision trunk','loaf seal and iron hoops',17,d=>chest(d,0));
study('reed_hamper','Fixture','reed hamper','basket weave and willow handle',15,hamper);
study('caravan_bale','Fixture','caravan bale','crossed ropes and shipment tag',17,bundle);
study('frost_supply_sled','Fixture','frost sled','swept runners and towline',20,sled);
study('waterlogged_cargo','Fixture','soaked cargo','cross braces and ripples',17,cargo);
study('mire_tar_cask','Fixture','mire cask','seeping pitch and staves',16,cask);
study('banded_ore_skip','Fixture','ore skip','wheels and open load',17,ore);
study('reliquary_chest','Fixture','burial chest','tapered lid and skull lock',17,reliquary);
study('canopic_urn_stand','Fixture','canopic stand','three glazed vessels',17,jars);
study('munition_strongbox','Fixture','iron strongbox','riveted straps and hazard bars',18,d=>chest(d,2));
study('gilded_sky_coffer','Fixture','sky coffer','gold feathers and sapphire',16,d=>chest(d,3));
