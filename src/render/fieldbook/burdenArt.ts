import {footfall,hoofStep,pulseAt,swayAt} from './livingMotion';
import {plate} from './expedition';
import type {Brush} from './portraitInk';

const walnut='#684435',oak='#9f663d',horn='#e6cca2',moss='#75955c',iron='#747682';
function archer(d:Brush){
  const {t,dark,bone,at,pair,e,oval,ring,l,cord,hook,fleck}=d;
  oval('#72513d',-23,0,53,43);
  pair(s=>{
    cord('#977252',15,-7,20,3,52,55+s*t*8,48);
    hook('#c49e70',24,-4,6,-38,62,-86,43);
  });
  at(51,44,.17*t,()=>{
    l(bone,3,-43,-15,-12,33,63,21);
    cord(oak,8,-43,-15,26,77,63,21);
  });
  oval('#ab8253',12,0,44,33);pair(()=>oval(walnut,50,48,11,9));oval(walnut,54,0,21,15);
  pair(()=>{ring(horn,12,0,32,24,21,.31,-1.1,3.73);fleck(dark,30,18,6);e(dark,65,5,3)});
}
export function bull(d:Brush,rider=archer){
  const {t,dark,glow,at,pair,e,oval,p,cord,hook,fleck}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const hoof=d.stride===undefined?undefined:hoofStep(d.stride,s,j>0);
      const x=48*j-12+(hoof?41*hoof.reach:j*s*8*t),y=hoof?66-19*hoof.lift:48;
      if(hoof)cord(walnut,21,39*j,32,x,y);
      oval(walnut,x,y,25,17);
    }
    hook(horn,26,55,24,95,83,137+12*swayAt(d.stride,.9),63+t*9);
  });
  hook(walnut,12,-71,3,-103,5,-109,28+t*14+24*swayAt(d.phase??d.stride,1.27));
  oval('#875336',-8,0,95,55);
  pair(()=>{for(let j=0;j<3;j++)hook('#56352b',23,48,15+j*11,28,18+j*19,1,26+j*16)});
  oval('#6d412e',67,0,40,31);oval('#b48765',99,0,18,21);
  pair(()=>{e(dark,105,8,5,4);fleck(glow,78,18,5)});
  p(walnut,-90,-69,7,-69,7,69,-90,69);
  for(let j=-3;j<=3;j++)cord(oak,13,-86,j*20,3,j*20);
  cord('#684124',8,-88,-71,-88,71);
  pair(()=>{cord('#bb854c',8,-92,74,8,74);fleck(horn,-82,69,6);at(-35,50,-.19,()=>!d.world&&rider(d),8/21)});
}
function mortar(d:Brush){
  const {t,dark,at,e,oval,l,cord,halo}=d;
  oval('#c3a272',-16,0,75,68);
  const q=[];
  for(let i=0;i<48;i++){const r=i*1.28+6,a=i*.28+.13*t;q.push(-15+r*Math.cos(a),r*Math.sin(a))}
  l('#855c3e',11,...q);l('#ead3a0',5,...q);
  const kindle=pulseAt(d.phase,2.53,6);
  at(26-11*kindle,0,-.22+.17*t+.34*swayAt(d.phase,.96),()=>{
    cord(iron,37,0,0,56,0);
    oval('#bea46f',51,0,21,28);oval(dark,56,0,15,19);e('#d47736',59,0,8);
    halo('#fd7531',59,0,19+7*t+33*kindle);
  });
}
function whelk(d:Brush){
  const {t,at,pair,oval,b,l,cord,hook,fleck}=d;
  const phase=d.phase??d.stride;
  const reach=14*swayAt(d.stride);
  b('#758963',-135+13*swayAt(d.stride,2.14),0,-66,-53,67+reach,-43,110+reach,0,62+reach,42,-92,50);
  oval('#91a979',51+reach,0,48,29);
  pair(s=>{
    const x=112+reach-21*pulseAt(d.phase,3+s*.49,8),y=49+s*t*13+15*swayAt(phase,s*1.1);
    cord('#94ad7b',7,59+reach,12,81+reach,46,x,y);
    fleck('#202527',x,y,9);hook('#c6d991',7,77+reach,7,109+reach,15,127+reach,7+t*7);
    for(let j=0;j<3;j++){
      const fold=8*swayAt(d.stride,1.2-.4*j);
      l('#445a46',4,13+9*j+fold,18,7+10*j+fold,33);
    }
  });
  at(-55,0,0,()=>!d.world&&mortar(d),11/16);
}
function brood(d:Brush){
  const {t,oval,l,hook,fleck}=d;
  const phase=d.phase??d.stride,kick=pulseAt(phase,2.36,8);
  oval('#d1ac96',0,0,58+t*8+6*kick,79-4*kick);
  for(let j=0;j<4;j++){
    const stir=pulseAt(phase,1.4*j,9);
    oval('#a95567',(j%2?1:-1)*(14+10*stir),j*32-49+5*swayAt(phase,j),23+3*stir,19-4*stir,.59*stir);
  }
  l('#efb0a4',7,-23,-65,-49-8*kick,-14,27,47,-3,76);
  hook('#944555',12,33,-39,74,-6,51,51+t*11);
  fleck('#ffd6a8',-4,15,10+5*kick);
}
function sow(d:Brush){
  const {t,at,pair,e,oval,l,cord,hook,fleck}=d;
  const flesh='#984458',wave=d.phase??d.stride;
  pair(s=>{
    // Keep both ends tied to the separate, breakable sac actors.
    const tug=14*swayAt(wave,s*1.36);
    cord(flesh,23,-35,22,-73+tug,63,-20,105);
    hook('#b44953',13,21,24,48+tug,115,-20,105);
    at(-20,105,.16*t*s,()=>!d.world&&brood(d),9/19);
  });
  oval('#622e40',-3,0,88,57);
  for(let j=0;j<5;j++){
    const x=j*24-66+10*swayAt(wave,j*.88);
    cord(j%2?flesh:'#b86464',16,x,-43,x-26,-9,x-11,45);
    l('#ec9382',3,x,-32,x-19,-7,x-11,33);
    l('#4b2631',5,x-22,9,x+5,3);
  }
  oval(flesh,59,0,38,34);
  pair(()=>{fleck('#ffd197',56,18,7);hook(horn,10,74,19,99,46,108,14+t*7)});
  const snort=pulseAt(wave,.4,9)+pulseAt(wave,1.49,8);
  oval('#de8078',87+7*snort,0,18,24+4*snort);pair(()=>e('#541b2b',92+7*snort,9,7+3*snort,5+2*snort));
}
function maw(d:Brush,cold:boolean){
  const {t,dark,bone,glow,pair,shade,e,oval,l,hook,fleck}=d;
  const col=cold?'#72b8de':'#ca5630';
  const breath=pulseAt(d.phase,cold?4.5:1.36,4);
  pair(()=>{
    if(cold)for(let i=0;i<4;i++)hook('#e8f7fb',16,16-17*i,29,-9-18*i,53,-23-20*i,63+t*8+23*swayAt(d.phase,.64*i));
    else{
      hook(horn,23,-32,28,-38,78,32,65);
      hook('#ff9b3f',23,-18,7,-81,9,-113-27*breath,38+t*16);
    }
  });
  oval(col,-9,0,76,50);oval(shade(col),47,0,45,39);e(dark,53,0,34+10*breath,30+9*breath);
  if(breath>.01)d.halo(cold?'#b8f9ff':'#ff993a',77,0,66*breath);
  pair(()=>{
    l(shade(col),12,3,21,19,36);fleck(glow,9,29,8);
    for(let j=0;j<4;j++)hook(cold?'#dcf9ff':bone,10,29+j*15,26-j%2*4,35+j*14,16,42+j*14,4+9*(j%2)+6*t+15*breath);
    if(cold)hook('#cceffc',7,75,9,119,24,133,7+t*9);
  });
}
function ettin(d:Brush){
  const {t,at,pair,oval,l,cord}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const fist=s*t*14-(step?21*step.reach:0);
    cord('#9a794f',28,-17,45,-47,83,7,103,36+fist,95);
    oval('#926944',37+fist,96,24,21);
    for(let i=-1;i<2;i++)l('#523932',4,47+fist,95+i*8,58+fist,94+i*8);
    oval('#624f44',step?-47+28*step.reach:-47,step?43-16*step.lift:32,29,17);oval('#a48054',8,46,41,35);
    cord('#92734e',26,6,30,68,50);
  });
  oval('#aa855c',-8,0,60,64);
  pair(()=>{oval('#75624f',-16,53,24,26);l('#e0c99e',4,-35,55,-13,73,2,65);l('#87493b',6,9,11,31,19,23,0)});
  for(let j=0;j<3;j++)cord(j%2?'#745543':iron,13,-48+j*17,-58,-55+17*j,0,-47+j*17,58);
  pair(s=>at(70,50,.21+t*.11*s,()=>!d.world&&maw(d,s===-1),.54));
}
function idol(d:Brush){
  const {t,dark,bone,glow,pair,e,oval,p,l,cord,hook}=d;
  pair(()=>hook(walnut,12,-9,29,-44,69,-85,76+t*10+24*swayAt(d.phase,1.14)));
  cord(oak,24,-100,0,32,0);
  for(let i=-2;i<=2;i++)oval(i%2?'#bb5c24':'#d67830',9-i*i*4,i*17,51-i*i*4,24);
  pair(()=>{hook(bone,14,5,37,35,66,60,47);p(dark,13,8,4,31,37,28);e(glow,19,22,8,5+6*pulseAt(d.phase,1.6),.27)});
  l(dark,7,46,-21,37,-7,49,4,41,22);
  hook('#73914a',13,-31,0,-65,24,-71,7);
  pair(()=>hook('#ffd175',5,-29,18,11,56+29*pulseAt(d.phase,2.04),28,38));
}
function porter(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,p,l,cord,hook}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const grip=12*t*s-(step?21*step.reach:0);
    if(step)oval(walnut,-26+36*step.reach,45-12*step.lift,26,14);
    cord(walnut,12,5,16,4,77,47+grip,87);
    for(let j=0;j<3;j++)hook('#c79750',7,45+grip,87,67+(step?grip:0),76+j*10,81+(step?grip:0),67+j*20);
    cord(walnut,9,-34,10,-61,51,-89,58+11*swayAt(d.phase??d.stride,.62*s));
    l(gold,6,4,56,24,50);
  });
  p('#93663c',-81,-44,42,-41,42,41,-81,44);
  for(let i=-2;i<=2;i++)cord('#bb935b',7,-78,16*i,38,i*16);
  for(let i=0;i<4;i++)l(walnut,6,i*27-50,-41,i*27-50,41);
  oval('#564134',47,0,31,32);oval(bone,54,0,24,22);
  pair(()=>e(dark,54,10,7,5));
  l(walnut,4,67,-10,67,10);
  at(-90,0,0,()=>!d.world&&idol(d),14/16);
}
function boneLash(d:Brush){
  const {t,dark,bone,pair,e,oval,hook}=d;
  const snap=pulseAt(d.stride??d.phase,1,9);
  oval('#d2bfa2',4,0,70,55);
  pair(()=>{hook(bone,19,40,31,107,60,117,12+t*11+29*snap);oval('#392b34',37,25,21,15);e('#c9f7d6',42,26,8+6*snap)});
  oval(bone,57,0,18,16);e(dark,63,0,6,9);
  pair(()=>hook('#a49579',13,-19,30,-29,67,-72+14*swayAt(d.stride??d.phase,1.27),58+t*9));
}
function vertebra(d:Brush,i:number,tip:boolean){
  const {bone,pair,oval,cord,hook}=d;
  const kick=pulseAt(d.phase,1+i*.49,9);
  cord('#866d64',23,-72,0,75,0);
  oval('#d6c3a4',0,0,47,42);
  pair(()=>{hook(bone,25,6,27,-7,65,(i%3?-35:-61)+22*kick,(i%3?36:64)+19*kick)});
  if(tip)d.at(0,0,.8*kick-.28*swayAt(d.phase,i*.49),()=>hook('#b98074',34,-7,0,-123,-37,-139,46));
}
function trophy(d:Brush,hornCall:boolean){
  const {t,dark,bone,gold,pair,e,oval,ring,p,l,cord,hook,fleck}=d;
  if(hornCall){
    cord(walnut,46,-55,0,49,0);
    hook('#ddb871',52,24,0,-57,-76,-97,36+t*14);
    oval('#c88a49',37,0,35,53);e('#56353a',42,0,24,40);
    ring(gold,5,40,0,30,47);
    if(d.phase!==undefined){
      const u=d.phase/(2*Math.PI);
      d.c.save();d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
      ring(gold,6-4*u,41,0,29+101*u,43+85*u,0,-.91,.91);
      d.c.restore();
    }
  }else{
    cord(oak,13,-106,0,67,0);p('#ae3b36',-18,-29,-102,-62+t*14+27*swayAt(d.phase,.9),-83,-6+12*swayAt(d.phase,.3),-19,0);
    pair(()=>{hook(bone,14,11,26,-6,65,-63,43);fleck(bone,-43,19,11)});
    oval('#a97845',13,0,50,40);pair(()=>e(dark,28,17,11,7-6*pulseAt(d.phase,2.7,17),-.3));l(bone,6,48,-13,48,13);
  }
}
export function horde(d:Brush,face?:()=>void){
  const {t,dark,bone,glow,at,pair,e,oval,ring,p,l,cord,hook,fleck}=d;
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const thrust=s*t*11-(step?25*step.reach:0);
    if(step)oval(walnut,-13+44*step.reach,54-18*step.lift,38,24);
    cord('#5e7044',27,-11,52,-8,95,43+thrust,93);
    oval('#7f8b52',57+thrust,100,25,22);
    for(let j=-1;j<=1;j++)l('#443d36',3,60+thrust,101+j*8,76+thrust,101+j*8);
    cord(walnut,12,27+thrust,74,22+thrust,106);
    oval('#575b64',-6,54,33,29);ring('#ac955b',4,-5,54,27,22);
    if(face)return;
    p(moss,8,19,0,62,70,95,41,22);
    hook('#556036',15,21,34,26,62,58,84);
  });
  oval('#555866',-14,0,59,59);
  for(let j=0;j<4;j++)cord('#818582',10,-66+j*15,-41,-76+j*15,0,-66+j*15,41);
  if(face){
    face();
    pair(s=>at(-55,55,-.22,()=>!d.world&&trophy(d,s>0),.4));
    return;
  }
  oval(moss,30,0,46,44);
  pair(s=>{
    hook('#e2c685',19,15,20,-24,58,-42,12);
    l('#9f794d',4,2,25,9,38);
    l('#343223',11,40,8,56,26);fleck(glow,52,17,5);
    hook(bone,9,68,16,86,37,80,6);
    l('#893a33',5,30,30,40,38);
    at(-55,55,-.22,()=>!d.world&&trophy(d,s>0),.4);
  });
  oval('#526138',71,0,17,12);pair(()=>e(dark,79,6,4));
  l('#c14d38',6,3,0,20,-4,16,4,36,0);
}
plate('siegeback_aurochs','Beast','war aurochs','two archers on a timber platform',38,bull);
plate('howdah_archer','Part','goat rider','ram horns and bow',13,archer);
plate('mortar_whelk','Aquatic','mortar snail','smooth foot and stalk eyes',26,whelk);
plate('whelk_mortar','Part','shell battery','rebored whorl',17,mortar);
plate('vat_sow','Mass','brood carrier','stitched ribs and flank sacs',29,sow);
plate('birthing_sac','Part','brood sac','veined grubs',12,brood);
plate('twinmaw_ettin','Upright','two headed ettin','twin breathing heads',20,ettin);
plate('ogre_maw_ember','Part','ember jaw','swept horns',11,d=>maw(d,false));
plate('ogre_maw_rime','Part','rime jaw','long frost fringe',11,d=>maw(d,true));
plate('effigy_porter','Upright','walking shrine','wicker frame and painted mask',16,porter);
plate('carven_idol','Part','curse idol','carved gourd',12,idol);
plate('marrow_whip','Coiled','bone lash','skull and hooked vertebrae',15,boneLash,vertebra);
plate('goblin_colossus','Upright','goblin colossus','oversized ears and two trophies',76,horde);
plate('hordefather_warhorn','Part','war horn','golden bell',16,d=>trophy(d,true));
plate('hordefather_idol','Part','war idol','skewered head and pennant',15,d=>trophy(d,false));
