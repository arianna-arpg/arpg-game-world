import { Edges } from './edges.js';
import { Curios } from './curios.js';
import { Relics } from './relics.js';
import { Works } from './works.js';
import { Hazards } from './hazards.js';
import { Encounters } from './encounters.js';
// Shared by the game painter and the offline player. Repainting the
// geometry keeps the ground still and avoids dissolving through two gates.
export const Switches=(()=>{
 const {cos,sin,PI,min,max}=Math,clamp=v=>max(0,min(1,v)),ease=u=>(u=clamp(u),u*u*(3-2*u));
 const changes=new WeakMap();
 const duration=id=>/^iron_cage/.test(id)?.69:/^cask_/.test(id)?.48:.9;
 function draw(g,from,to,u,clock,options){
  if(Encounters.matches(to))return Encounters.change(g,from,to,u,clock,options);
  const coffer=to.startsWith('sinking_'),call=to.startsWith('instrument_');
  const hazard=/^(ley_cap_|cask_|deadfall_)/.test(to);
  const works=/^(ward_seal|waystone_|survey_spire)/.test(to);
  const one=(id,m)=>works?Works.draw(g,id,0,0,3,false,m):(hazard?Hazards:coffer||call?Relics:Curios).draw(g,id,3,clock,m);
  if(u>=1||from===to)return one(to);
  if(u<=0)return one(from);
  if(hazard)return Hazards.change(g,from,to,u,clock);
  const {at,dot,shape,oval,arc,grad,wash,line,flake}=Edges.tools(g);
  const red='#fb2435',dark='#24172a',gold='#ffc176',light='#fff7ce',k=ease(u),f=sin(PI*u);
  function bits(x,y,r,c,amount=14,heavy=false){
   for(let j=0;j<amount;j++){
    const v=clamp((u-.04*(j%5))*1.22),a=j*2.4;
    if(!v||v===1)continue;
    const X=x+r*(.5+j%6*.1)*cos(a)*v,Y=y+v*r*.37*sin(a)-(.52+.16*sin(a))*r*sin(v*PI)+(heavy?17*v*v:-18*v);
    g.save();g.globalAlpha*=sin(v*PI);
    if(heavy)at(X,Y,v*(3+j),()=>shape([-3,-1,2,-3,3,2,-2,2],j%3?c:gold,dark,.9));
    else {dot(X,Y,1+j%3*.6,j%4?c:light);wash(X,Y,6,6,c+'80')}
    g.restore()
   }
  }
  if(works){
   const beacon=to.startsWith('survey'),stone=to.startsWith('waystone'),final=to.endsWith('unsealed');
   const col={rime:'#9beaff',slag:'#ff7231',briar:'#c4d861',bonewax:'#fbd39e',lattice:gold}[to.split('_')[1]]||'#76ffdb';
   if(stone){
    if(k<.97)one(from,{remaining:final?0:10-2*(+to.at(-1)),shift:k});else one(to);
    bits(0,-13,43,col,17,true)
   }else if(beacon){
    one(k<.39?from:to);
    bits(0,-21,26,col,13);
    g.save();g.globalAlpha=f;
    for(const s of [-1,1])shape([-4,-17,4,-17,s*31*k+6,-66,s*31*k-6,-66],col+'58');
    g.restore()
   }else{
    if(k<.1)one(from);else one(to,{shift:k});
    bits(0,-6,46,col,22,true)
   }
   g.save();g.globalAlpha=f;
   wash(0,-16,46,42,col+'cd');
   if(!stone||final)oval(0,beacon?-24:-6,12+46*k,7+31*k,null,col,1.3);
   g.restore()
  }else if(to.startsWith('iron_cage')){
   const left=+from.at(-1),opening=to.endsWith('open');
   if(!left||!opening&&+to.at(-1)>=left){one(k<.5?from:to);return}
   const y=[0,17,-18,6][left],swing=ease((u-.26)/.72);
   if(u<.09)one(from);else one(to,{swing});
   // Two anchored ends curl back and fall away after each strike.
   if(u>.09&&u<.81)for(const s of [-1,1]){
    const v=clamp((u-.09)/.72);
    let x=s*30,Y=y;
    for(let j=0;j<5;j++){
     const a=v*(.93+j*.39)-sin(v*6)*.5;
     x-=s*cos(a)*5.45;Y+=sin(a)*5;
     g.save();g.globalAlpha=1-ease((v-.54)*2.18);
     at(x,Y,-s*a,()=>{oval(0,0,3.9,j%2?2:3,null,dark,3.6);oval(0,0,3.9,j%2?2:3,null,gold,1.77)});
     g.restore()
    }
   }
   g.save();g.globalAlpha=1-ease(u*2.1);wash(0,y,27,17,'#ffae43');line(light,1.6,-12,y+9,12,y-10);g.restore();
   bits(0,y,29,gold,13,true);
   if(opening)bits(0,-5,40,from.includes('feral')?red:'#a6eeff')
  }else if(to.startsWith('blood_chalice')){
   const end=to.endsWith('spent'),a=+from.at(-1)||0,b=+to.at(-1)||0;
   const q=ease((u-.28)/.6),v=a+(b-a)*q;
   one(q<.5?from:to,{level:v});
   if(!end&&u<.4){
    const h=clamp(u/.4),y=-62+43*h*h;
    shape([0,y-8,3.6,y-1,3,y+3,0,y+5,-3,y+3,-3.6,y-1],red,'#610f2e',1.4);
    dot(-1,y,1.3,light)
   }
   g.save();g.globalAlpha=sin(PI*q);
   oval(0,-21,4+q*13,2+q*4,null,'#ffbeb3',1.33);
   wash(0,-18,38,26,'#ff132fe6');
   for(let j=0;j<12;j++){
    const x=sin(2.4*j)*(end?14:22*q),y=-21+(end?43*q*q-6*sin(j):sin(PI*q)*(-12-7*cos(j)));
    oval(x,y,1.45,end?4:2,red,'#7b1031',.8)
   }
   g.restore()
  }else if(to.startsWith('casket')){
   const y=[0,21,-9,6][+from.at(-1)]||0;
   if(u<.16)one(from);else one(to,{swing:ease((u-.22)/.78)});
   bits(-3,y-5,40,'#b0a2a2',14,true)
  }else if(coffer){
   const a=+from.at(-1)||0,open=to.endsWith('opened'),b=to.endsWith('submerged')?4:open?0:+to.at(-1);
   const depth=a+(b-a)*ease(u*(open?1.65:1));
   one(open&&u>.61?to:from,{depth});
   if(open)bits(0,-6,36,gold,17);
   else{
    g.save();g.globalAlpha=f;
    for(const s of [-1,1])for(let j=0;j<3;j++){
     const x=s*(28+u*15+5*j),y=17-depth*11+3*sin(5*u+j);
     arc(x-6,y,x,y-5,x+7,y-1,to.includes('rift')?'#e9beff':'#ffe09c',1.25)
    }
    g.restore()
   }
  }else if(to.startsWith('scavenger')){
   // Excavate in two passes down the grave.
   for(const side of [-1,1]){
    g.save();g.rotate(.36);g.beginPath();g.rect(-85,-64+125*k,170,side*145);g.clip();g.rotate(-.36);
    one(side<0?to:from);g.restore()
   }
   bits(0,-21+36*k,47,'#854c34',27,true)
  }else{
   const color=to.includes('ironbark')?'#aaff7a':/quicksilver|anvil/.test(to)?'#a6f6ff':/flesh/.test(to)?red:to.includes('spire')?'#cb97ff':gold;
   const lit=to.endsWith('lit'),rack=to.startsWith('rack_');
   g.save();
   if(call)g.rotate(.064*sin(u*22)*f);
   one(k<(lit?.2:.51)?from:to);g.restore();
   if(call){
    for(let j=0;j<3;j++){
     const v=clamp(1.4*u-.2*j);
     if(!v)continue;
     g.save();g.globalAlpha*=sin(PI*v);oval(0,-6,12+60*v,8+33*v,null,color,2.7-1.6*v);g.restore()
    }
   }else if(!rack&&!lit)for(let j=0;j<5;j++){
    const y=-12-29*u-3*j;
    wash(7*sin(j+9*u),y,9+6*u,10,color+Math.floor(95*f).toString(16).padStart(2,'0'))
   }
   bits(0,lit?8:-13,rack?39:26,color,lit?21:14)
  }
 }
 function world(g,d,now,options){
  let h=changes.get(d);
  if(!h||h.current!==d.kind){
   h={from:h?.current||d.kind,current:d.kind,start:now};changes.set(d,h)
  }
  draw(g,h.from,h.current,(now-h.start)/duration(d.kind),now*.64,options)
 }
 return {world,draw}
})();
