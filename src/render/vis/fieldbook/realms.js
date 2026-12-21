import { Wild } from './wild.js';
import { Edges } from './edges.js';
import * as Devices from '../campaignStandard';
// All lengths are world units. Artwork and the main renderer receive the
// same elapsed time. No text or font glyphs are used in the painted gates.
export const Realms35=(()=>{
const {sin,cos,PI,abs,max,min,pow}=Math,{tone,mix,rand,clamp}=Wild;
const ease=x=>(x=clamp(x),x*x*(3-2*x));
function paint(g,props,t,phase=3){
 for(const d of props){
  g.save();g.translate(d.pos.x,d.pos.y);g.lineCap='round';g.lineJoin='round';
  draw(g,d,t,phase===3);g.restore()
 }
}
function draw(g,d,t,full,action){
 const {shape:S,oval:O,line:L,grad:G,box:B,arc:A,at,alpha,wash:W}=Edges.tools(g);
 const k=d.id,hue=d.color,n=rand(387),u=clamp(t/d.seconds),rise=ease(u),a=full?t:0;
 const silver='#ecf4ec',gold='#ebbd75',bone='#dbc59b',cold='#9ffae3',hot='#ff8436',fire='#ffdb8c';
 const pulse=.5+.5*sin(3*a),sides=f=>{for(const s of [-1,1]){g.save();g.scale(s,1);f(s);g.restore()}};
 const shade=(x,y,w,h,c)=>G(x-w,y-h,x+w*.58,y+h,tone(c,.38),c,tone(c,-.58));
 const rail=(x,y,X,Y,w,c)=>{
  L(tone(c,-.5),w+.38,x,y+.27,X,Y+.27);L(c,w,x,y,X,Y);
  if(full)L(tone(c,.43),w*.26,x-w*.23,y-w*.2,X-w*.23,Y-w*.2)
 };
 function shard(x,y,r,h,rot,c,glow=false){
  at(x,y,rot,()=>{
   S([-r,-h*.23,0,-h,r,-h*.33,r*.6,0,-r*.73,1],shade(0,-h/2,r,h*.6,c));
   S([0,-h,r,-h*.33,r*.6,0,-r*.18,0],tone(c,-.32));
   if(full){
    S([-r,-h*.23,0,-h,-r*.29,-h*.26],tone(c,.43));
    L(tone(c,.68),.55,-r,-h*.23,0,-h,r*.85,-h*.42);
    L(tone(c,-.43),.5,-r,-h*.23,-r*.29,-h*.26,r,-h*.33);
    if(glow)W(-r*.12,-h*.78,r*2,r*2,tone(c,.32)+'9c')
   }
  })
 }
 function sparks(c,w,h,num,flow=0,down=false,y=8){
  if(full)for(let i=0;i<num;i++){
   const f=(a*(.21+.05*sin(i))+.618*i)%1,b=sin(i*14.6)*w*.85+flow*(f-.5)+sin(i+f*6)*2.2,v=y-h*(down?1-f:f);
   alpha(sin(f*PI)*.95,()=>{W(b,v,3.4,3.4,c+'91');O(b,v,.4+.23*(i%3),.93,c,null,0,flow*.018)})
  }
 }
 function firelight(x,y,r,c){
  W(x,y-2,3*r,4*r,c+'8d');O(x,y+1,r,r*.39,'#674339');
  for(let j=0;j<4;j++){
   const h=r*(1.7+.54*sin(a*6+j*3.7)-.17*j),b=x+r*sin(j*7)*.6;
   S([b-r*.74,y,b-r*.63,y-h*.58,b+r*.75*sin(j+a*4),y-h,b+r*.65,y-h*.42,b+r*.7,y],j===0?c:tone(c,.25*j))
  }
 }
 function block(x,y,w,h,c){
  const r=w/2;
  S([x-r,y-h+.8,x-r+1.8,y-h,x+r-.5,y-h,x+r,y-1,x+r-1,y,x-r+.4,y],G(x-r,y,x+r,y,c,tone(c,-.13),tone(c,-.48)));
  S([x-r,y-h+1,x-r+1.6,y-h-1,x+r-2,y-h-1.4,x+r,y-h+.2,x+r-1,y-h+1.3],tone(c,.19));
  if(full){L(tone(c,.38),.63,x-r+.4,y-h+1,x+r-1,y-h+.6);L(tone(c,-.44),.65,x-r+.6,y-.2,x+r-1,y-.2)}
 }
 // A distant horizon, silhouettes and a walkable, foreshortened approach
 // share a clipping path. Hard edges finish at the inner face of the jamb.
 function beyond(w,h,c,sky='tower',y=12){
  const apex=y-h,mid=y-h*.43;
  g.save();g.beginPath();g.moveTo(-w,y);g.lineTo(-w,y-h*.57);g.quadraticCurveTo(-w*.86,apex+4,0,apex);
  g.quadraticCurveTo(w*.87,apex+4,w,y-h*.57);g.lineTo(w,y);g.closePath();g.clip();
  B(-w,apex,w*2,h,G(0,apex,0,y,'#211729',tone(c,-.34),tone(c,.18),'#302337'));
  if(full){
   W(-3,mid,w*1.1,h*.65,tone(c,.6)+'cd');
   if(['rose','rime','pike','antler','chalice','steppe'].includes(k)){
    const sun=k==='pike'?6:4.2;
    O(-3,mid-3,sun,sun,tone(c,.72));
    if(k==='chalice')O(-1,mid-4.6,sun*.92,sun*.92,tone(c,-.22))
   }
   if(k==='ossuary'||k==='relic'){
    for(let j=-3;j<=3;j++){
     const x=j*6-1,y=mid-6+sin(j*23)*3;
     L('#453844',1.7,x,mid+8,x,y);L('#453844',1.26,x-2,y+2.5,x+2,y+2.5)
    }
   }
   for(let j=0;j<2;j++){
    const tint=mix(c,'#171428',.56+.26*j);
    for(let i=-6;i<=6;i++){
     const x=i*w*.187+j*2,r=1.1+n()*2.5,b=mid+6+j*5,z=b-(4+abs(i)*2.8)*(.28+n()*.89);
     if(k==='ossuary'||k==='relic')S([x-r*2,b,x,z+8,x+r*2.5,b],tint);else if(sky==='peak')S([x-r*2,b,x,z-3,x+r*2.5,b],tint);
     else if(sky==='wood'){L(tint,1,x,b,x,z);S([x-r*1.6,b-4,x,z-4,x+r*1.5,b-4],tint)}
     else if(sky!=='void'){
      B(x-r,z,r*2,b-z,tint);
      if(i%2===0)S([x-r-1,z+1,x,z-5,x+r+1,z+1],tint);
      if(i%3)L(c,.65,x,z+1,x,z+3)
     }
    }
   }
  }
  if(sky!=='void'){
   B(-w,mid+5,w*2,y-mid,G(0,mid+5,0,y,tone(c,-.42),'#221c29'));
   for(let j=0;j<6;j++){
    const f=pow(j/6,1.6),v=mid+4+(y-mid-4)*f,r=w*(.1+.85*f);
    S([-r,v,r,v,r+1,v+1.6,-r-1,v+1.6],mix(c,'#242031',.25+.51*f));
    L(tone(c,.45),.46,-r,v,r,v)
   }
  }
  g.restore()
 }
 function contact(w,c){
  W(3,12,w*1.59,19,'#1b102578');W(0,13,w*1.21,10,'#201023cc');
  if(full){
   W(0,-6,w*1.76,46,c+'53');
   W(0,12,w*.96,14,c+'83');
   for(let i=0;i<18;i++){
    const x=(n()-.5)*w*2.3,y=10+n()*12,r=n()*1.9+.35;
    if(abs(x)<w*.5)continue;
    O(x+.4,y+.5,r*1.3,r*.59,'#27182468');O(x,y,r,r*.53,mix('#443e44',c,n()*.35))
   }
  }
 }
 function steps(w,c,light){
  for(let j=0;j<3;j++){
   const y=11+j*3.1,r=w+j*1.8;
   block(0,y,2*r,3.6,tone(c,.06-j*.085));
   L(light+'ac',.57,-r*.4,y-2.9,r*.39,y-2.9);
   if(full)for(const s of [-1,1])L('#20182780',.62,s*(r*.56+j%2*5),y-3,s*(r*.55+j%2*5),y)
  }
  if(full)W(0,13,w*.83,6,light+'82')
 }
 // Tapered, swept forms with changing normals along the spine.
 function horn(x,y,cx,cy,X,Y,w,c,bands=0){
  const pts=[];
  for(let j=0;j<=14;j++){
   const q=j/14,p=1-q,px=x*p*p+2*p*q*cx+X*q*q,py=y*p*p+2*p*q*cy+Y*q*q;
   const b=Math.atan2((cy-y)*p+(Y-cy)*q,(cx-x)*p+(X-cx)*q),r=w*p**.82;
   pts.push({x:px,y:py,u:-sin(b)*r,v:cos(b)*r})
  }
  function edge(j,s){const p=pts[j];return [p.x+s*p.u,p.y+s*p.v]}
  const side=(s)=>pts.flatMap((_,i)=>edge(i,s));
  const band=(s)=>[...pts.keys()].reverse().flatMap(i=>edge(i,s));
  S([...side(-1),...band(1)],G(x,y,X,Y,tone(c,-.48),c,tone(c,.45)));
  if(full){
   S([...side(.13),...band(1)],tone(c,-.54)+'96');L(tone(c,.45),.53,...side(-.57));
   for(let i=0;i<bands;i++){const j=1+Math.floor(i*10/bands);L(tone(c,-.46),.65,...edge(j,-1),...edge(j+1,.9))}
  }
 }
 if(action?.sky){beyond(...action.sky);return}
 const enter=action?.enter;
 const reveal=enter?1:ease(u/.17);
 if(reveal===0)return;
 g.globalAlpha*=reveal;
 if(d.riftForm){
  const iron='#74636a',lava='#ff6527',rock='#59404a',red='#fa3450';
  contact(34,hue);
  const open=ease((u-.15)/.78);
  const reduction=({foundry:[.97,.92],river:[1,.87],steppe:[1,.92],sanctum:[.94,.97],scar:[.85,.80]})[k];
  g.scale(...reduction);
  g.translate(0,10);g.scale(.28+.72*open,.08+.92*open);g.translate(0,-10);
  if(k==='foundry'){
   beyond(19,39,hot);
   sides(()=>{
    B(15,-24,10,33,shade(19,-8,9,25,iron));
    for(let j=0;j<4;j++)block(21-j,10-j*8,15-j*1.25,8.4,iron);
    shard(23,-20,5,18,.25,rock);
    rail(15,6,15,-17,1.65,lava);
    for(let i=0;i<3;i++)L(fire,.58,16+i*2,5,16+i*2,7-(i+a*5)%3)
   });
   block(0,-20,43,9,iron);block(0,-26,48,5,iron);
   for(let i=-4;i<=4;i++){O(i*4.7,-23.5,.82,.84,gold);if(i%2)S([i*4-2,-21,i*4+2,-21,i*4,-16],iron)}
   const beat=(a*.62)%1,drop=ease((beat-.42)*6)*(1-ease((beat-.62)*3)),y=-13+drop*12;
   block(0,8,18,5,iron);S([-5,4,-3,1,-11,-2,10,-2,6,1,5,5],shade(0,1,7,3,iron));L(fire,1,-10,-2,9,-2);
   B(-2,-20,4,21+y,shade(0,y,3,11,iron));block(0,y,12,7,iron);L(lava,1.25,-5,y,5,y);
   if(full&&beat>.54){
    const v=(beat-.54)/.46;
    alpha(1-v,()=>{W(0,-2,22,15,fire);for(let j=0;j<15;j++)O(sin(j*67)*(12+j)*v,-2-(12+j%6)*4*v*(1-v)+9*v*v,.61,.88,fire)})
   }
  }else if(k==='steppe'){
   beyond(25,32,hue,'peak');
   sides(()=>{
    for(let i=0;i<4;i++){
     const x=22-i*5;rail(x,6,x,-8-i%2*5,1.5,'#643832');shard(x,-8-i%2*5,1.65,5,.02,iron)
    }
    horn(24,10,37,-5,24,-28,5,bone,5);
    horn(26,10,34,9,40,-4,3.2,bone,3);
    horn(24,6,21,-20,0,-24,3.5,iron);
    for(let i=0;i<4;i++)shard(i*4.7+2,-22+i*i*.66,2.3,6+i%2*2,PI-.1,bone);
    block(24,12,13,5,rock);
    for(let i=0;i<3;i++)O(5+4*i,-5+sin(i)*2,.97,.68,fire);
   });
   sparks(fire,17,26,14,42)
  }else if(k==='river'){
   beyond(29,27,lava,'peak');
   for(let j=-3;j<=3;j++)shard(j*6,7,5,19+2*sin(j*8),.1*sin(j),rock);
   for(let i=-1;i<=1;i++){
    const x=i*13,h=16+3*sin(a*2+i);
    const sway=1.6*sin(a*3+i*7);
    S([x-6,11,x-4,3,x-3+sway,-h+5,x+2+sway,-h+5,x+4,1,x+7,10],G(0,-12,0,10,hot,lava,fire));
    A(x-1+sway,-h+5,x-3+sway,0,x+1,10,fire,1.54);
    L('#ffedb0',.76,x-2+sway,-h+5,x+1+sway,-h+5);
    for(let j=0;j<3;j++){
     const v=(a*1.04+i*7+j*.333+10)%1;
     A(x-1+j,7-h+v*h,x-3+j,9-h+v*h,x-3+j*2,13-h+v*h,fire,.9)
    }
    W(x,8,14,7,lava+'a8')
   }
   sides(()=>{for(let j=0;j<4;j++)shard(23+j*2,10-j*1.8,5,11+j*3,.12+j*.11,rock)});
   O(0,11,31,4,G(0,7,0,15,lava,hot,'#ad3e26'));for(let i=0;i<9;i++)O(sin(i*31+a*.21)*23,11+sin(i*6.9+a),1.7+.9*sin(i+a*4),.39,fire)
  }else if(k==='sanctum'){
   beyond(17,45,red);
   sides(()=>{
    horn(15,7,17,-27,0,-37,3.7,rock);
    for(let j=0;j<2;j++){
     const x=16+j*9;
     shard(x,9,6.9,45-j*17,.08,rock);shard(x,3,3,24-j*12,.07,red,true);
     for(let i=0;i<3-j;i++)block(x,9-i*10,14-i*2,3,iron)
    }
   });
   block(0,10,16,6,rock);block(0,6,19,3,iron);
   at(0,-14+sin(2*a),0,()=>{
    W(0,0,19,19,red+'bb');g.scale(.36+.64*abs(cos(a*1.3)),1);
    S([0,-13,10,0,0,13,-10,0],'#5e162c',red,2);S([-8,0,0,-4,8,0,0,4],fire);
    O(0,0,1.55,4.1,'#44162a');O(-1,-1,.7,1,silver)
   })
  }else{
   beyond(17,31,lava,'void');
   for(const s of [-1,1])for(let j=0;j<5;j++){
    const x=s*(14+j*3.7),h=30-j*4.7+sin(j*7+2*s)*5;
    shard(x,10,6,h,.14*s,rock);L(j?lava:fire,j?.63:1.3,x-s*4,9,x-s*5,12-h*.5,x+s*4,9-h)
   }
   W(0,3,15,18,lava+'aa');firelight(0,8,3,hot);
  }
  if(k!=='river')for(let j=-3;j<=3;j++){block(j*8,14+sin(j*12),8.7,4,rock);L(hot,.64,j*8-3,10+sin(j*12),j*8+3,10+sin(j*12))}
  sparks(k==='sanctum'?'#ff8390':fire,k==='sanctum'?19:23,k==='river'?27:40,11,5);
  return
 }
 if(d.crest){
  const c=({pike:'#c4b395',hook:'#896248',fang:'#805348',antler:'#705040',facet:'#5194b2',leaf:'#567153',relic:'#82778a',horn:'#8a644e',chalice:'#74465d'})[k];
  const metal=mix(gold,hue,.3),lit=tone(hue,.55),height={pike:43,hook:35,fang:37,antler:35,facet:41,leaf:41,relic:42,horn:36,chalice:44}[k];
  const top=9-height,wood=['antler','leaf','horn','hook','fang'].includes(k);
  const lock=enter?1:ease((u-.14)/.54),swing=enter?ease((u-.22)/.5):ease((u-.28)/.58);
  contact(35,hue);
  if(enter){
   steps(29,c,lit);
   const progress=ease(u/.34);
   g.beginPath();g.rect(-70,-88,140,100);g.clip();
   g.globalAlpha*=progress;g.translate(0,16*(1-progress))
  }else{g.translate(0,11);g.scale(1,.08+.92*ease(u/.43));g.translate(0,-11)}
  if(enter){g.save();g.globalAlpha*=ease((u-.35)/.41)}
  beyond(20,height,hue,k==='leaf'||k==='antler'?'wood':wood||k==='facet'?'peak':'tower',9);
  if(enter)g.restore();else steps(29,c,lit);
  sides(s=>{
   // Hinged panels turn away from the centre. Their free edges describe
   // an arc on the ground, while the hinge stays fixed to the stone.
   const dx=19*cos(swing*1.371),dy=6*sin(swing*1.371);
   S([19,9,19-dx,9+dy,19-dx,top+4+dy,19,top+11],G(19-dx,0,19,0,tone(c,-.59),c,tone(c,-.57)));
   for(let j=0;j<3;j++)L(metal,.84,19,4-j*9,19-dx,4-j*9+dy);
   L(gold,1.2,19-dx,top+5+dy,19-dx,9+dy);
   if(k==='leaf'||k==='antler'){
    horn(23,10,25,top-8,-2,top+2,6.45,c,4);
    horn(20,-7,19,10,34,14,3.2,c);horn(20,1,21,12,15,14,1.9,c)
   }else if(k==='facet'){
    for(let i=0;i<3;i++)shard(18+5*i,9,5,40-i*6,.08*i,c,true)
   }else{
    const tim=wood&&k!=='horn';
    if(tim){
     for(let j=0;j<3;j++)rail(20+3*j,9,20+4*j,top+5-j,3.8,tone(c,.08*j));
     for(let i=0;i<3;i++)L(tone(bone,-.32),1.05,18,2-i*2,28,-1-i*2);
    }else{
     for(let j=0;j<5;j++)block(22,9-j*6.2,10.8-j*.35,6.6,tone(c,.07*sin(j*13)));
     rail(19,7,19,-19,1.3,metal);rail(24,7,24,-19,.89,tone(c,.43));
    }
    block(22,11,15,5.8,c);block(22,-17,13,4,c);
    horn(22,-17,20,top-1,0,top-1,5,c);horn(18,-12,18,top,0,top+4,1.25,metal);
   }
   if(k==='pike'){
    shard(22,-20,5,23,.06,c);shard(22,-26,2,12,0,gold);
    for(let i=4;i>=0;i--)horn(6,-24+i,20,-21+i*2,37-i*2,-39+i*5,2.85,i%2?gold:bone);
    rail(21,6,21,-16,1.1,gold);
   }else if(k==='hook'){
    at(28,-23,-.21+.115*sin(a*2.8+s)+.54*(1-lock),()=>{
     for(let i=0;i<5;i++)O(0,i*3.6,1.24+i%2*.45,2.5,null,i%2?bone:metal,1.08);
     horn(0,16,2,35,10,19,3.3,'#bba483');shard(9,23,2.65,7,.19,bone)
    });
    rail(0,-26,28,-19,5,c);for(let j=0;j<3;j++)O(8+j*9,-24+j*2,.9,.92,gold);
   }else if(k==='fang'){
    horn(15,-25,13,-15,8,-6,4,bone);horn(25,5,36,0,33,-21,3.9,bone,4);
    S([21,-20,30,-19,29+sin(a*3),-3,26,-9,23,-6],shade(23,-10,8,9,hue));
   }else if(k==='antler'){
    horn(5,top+1,24,-20,27,-44,3.2,bone,4);
    horn(18,-27,15,-32,18,-42,1.8,bone);horn(22,-29,32,-30,35,-38,1.7,bone)
   }else if(k==='horn'){
    for(let i=0;i<15;i++){
     const b=i*.35,z=13-i*.61;
     O(21+z*sin(b),-22+z*cos(b),5-i*.24,4.5-i*.21,shade(21+z*sin(b),-22+z*cos(b),4,4,tone(bone,-.025*i)))
    }
   }else if(k==='leaf'){
    for(let j=0;j<16;j++){
     const x=10+18*sin(j*2.34)**2,y=top-1+(x-13)*.72+sin(j*4)*6;
     O(x,y,2.8,6.5,shade(x,y,3,6,j%2?hue:'#89ae59'),null,0,-.9+sin(j)*.74+sin(a*2+j)*.07)
    }
   }else if(k==='relic'||k==='chalice'){
    shard(22,-20,6,k==='relic'?17:24,.02,c);
    L(metal,.8,22,-22,22,top-4);
    block(22,2,9,4,c);
    if(k==='relic')firelight(22,-3,3.3,'#bc94ed');
    else{shard(22,-3,3.6,15,.02,hue,true);sparks('#fb6672',16,40,3)}
   }else{
    for(let j=0;j<3;j++)shard(7+7*j,-22+j,4,14-j*3+2*pulse,.34+j*.18,tone(hue,j*.08),true)
   }
   if(full&&k!=='leaf'&&k!=='facet'){
    const x=26,y=-16;
    S([x-3,y,x+3,y,x+3+sin(a*2+s),y+15,x,y+12,x-3,y+15],shade(x,y+12,4,10,hue));
    L(gold,.62,x-3,y+1,x+3,y+1)
   }
  });
  const lift=top+2-5*lock;
  if(k==='pike'){shard(0,lift,2.2,15,.01,gold);W(0,lift,18,20,gold+'77')}
  at(0,lift+1+(k==='facet'?1.45*sin(a*2):0),0,()=>{
   S([0,-9,10,-6,8,5,0,12,-8,5,-10,-6],G(-7,-8,5,11,lit,hue,tone(hue,-.53)),gold,1.16);
   L(tone(hue,-.39),.72,-8,-4,-6,4,0,10,6,4,8,-4);
   g.scale(.81,.81);Devices.paintCampaignDevice(g,k,hue)
  });
  if(k==='leaf'||k==='antler')for(let i=0;i<7;i++){
   const f=(a*.28+i*.618)%1;alpha(sin(PI*f),()=>O(22*sin(i*7+f),top+f*52,1.2,2.5,lit,null,0,f*8+i))
  }
  else sparks(lit,17,33,8);
  if(full){
   const f=a*.55%1;alpha(sin(f*PI),()=>L(lit,.82,-4-f*12,-9+f*23,4+f*12,-9+f*23));
   W(0,12,13+4*pulse,6,lit+'85')
  }
  return
 }
 if(k==='ossuary'){
  contact(44,cold);
  g.save();g.translate(0,10);g.scale(.33+.67*rise,.08+.92*rise);g.translate(0,-10);
  beyond(23,44,'#63a194');steps(27,'#706c70',cold);
  for(let i=0;i<5;i++){
   const f=(a*.25+i*.2)%1;
   alpha(.64*sin(PI*f),()=>W(sin(f*17+i)*11,9-29*f,8,12,cold+'9f'))
  }
  sides(()=>{
   for(let i=4;i>=0;i--){
    const x=21+i*4,y=-35+i*1.5;
    horn(5,y,12+i*6,-26,x,11,2.9,tone(bone,.09-i*.092),1);
    O(x,10,2.65,2.1,shade(x,9,3,3,bone));
   }
   for(let i=0;i<8;i++){
    const x=6+i*4.6,y=-33+.54*i*i;
    at(x,y,Math.atan(i*.23),()=>{
     S([-3,-4,0,-3,3,-5,4,2,0,5,-4,2],shade(0,-1,4,5,bone));O(0,0,1.5,1.2,'#5a4540')
    })
   }
   block(31,13,12,7,'#756565');firelight(31,5,3.1,cold);
  });
  at(0,-31,0,()=>{
   O(0,-2,10.5,9.5,shade(0,-4,10,10,bone));
   S([-8,2,-5,4,-4,10,4,10,5,4,8,2],shade(0,4,9,10,bone));
   sides(()=>{O(4.3,0,3.5,3.1,'#443238');W(4.3,0,4.4,4.3,cold);O(4.4,.3,1.2,1.2,silver);L('#97856c',.77,2,7,2,10)});
   S([0,2,2,5,-2,5],'#5c4441')
  });g.restore();sparks(cold,24,43,10);return
 }
 if(d.court){
  const glow=({rose:'#ff8048',rime:'#a1eaff',arc:'#ffe371',hunger:'#ff8bd8'})[k];
  contact(36,glow);
  g.translate(0,9);g.scale(.62+.38*rise,.21+.79*rise);g.translate(0,-9);
  if(k==='rose'){
   beyond(24,44,hot);steps(22,'#9e5347',fire);
   function petal(x,y,b,r,c){
    at(x,y,b,()=>{
     g.beginPath();g.moveTo(0,2);g.bezierCurveTo(-r,-r*.46,-r*.62,-r*1.3,0,-r*1.72);
     g.bezierCurveTo(r*.86,-r*1.17,r*.74,-r*.22,0,2);
     g.fillStyle=G(0,0,r*.21,-1.6*r,'#621834',c,hot);g.fill();g.strokeStyle='#ffb569';g.lineWidth=.72;g.stroke();
     A(0,.2,-r*.54,-r*.72,0,-1.64*r,'#ffcf80',.69);
     S([0,0,0,-1.59*r,r*.37,-r*.93,r*.25,-r*.41],'#8c233850')
    })
   }
   sides(()=>{
    for(let i=0;i<5;i++)petal(13+i*2,8-i*7,.13+i*.085+.44*rise-1.38*(i/4)**2,12.2-i*.59,i%2?'#cb3545':'#ae3642');
    horn(15,9,30,-27,0,-34,2.4,gold)
   });
   at(0,-32,0,()=>{
    for(let i=0;i<7;i++)petal(0,0,i*PI*2/7+a*.12,7.5,'#e63a4e');
    W(0,0,12,12,hot);O(0,0,3.7,4,fire)
   });
   for(let i=-2;i<=2;i++)firelight(i*4,8,4+sin(i*13),hot);
   for(let i=0;i<8;i++){const f=(a*.23+i*.618)%1;alpha(sin(PI*f),()=>petal(26*sin(i*6.8+f),f*53-33,4*f,1.8,'#e8454a'))}
  }else if(k==='rime'){
   beyond(24,49,'#649ed9','peak');steps(24,'#7599ae',glow);
   sides(s=>{
    for(let i=0;i<7;i++){
     const x=29-i*3,y=10-1.1*i*i;
     shard(x,y,i>3?4:7,(i>3?15:27)+5*sin(i*5+s),i<3?.45:-.55,'#82c3e8',i===4)
    }
    for(let j=0;j<4;j++)shard(25+3*j,14,4,9+j*3,.33+j*.2,'#79adda');
    for(let j=0;j<4;j++)shard(4+j*3.1,-37+j,2.7,8+sin(j*11)*4,PI,glow);
   });
   shard(0,-28,6,22+sin(a*2),0,glow,true);sparks('#ecfdff',21,48,25,7,true)
  }else if(k==='arc'){
   beyond(21,45,'#5494c8','peak');steps(29,'#64657a',gold);
   sides(s=>{
    for(let i=0;i<6;i++){
     const x=24-i*1.7,y=9-i*6+(i>2?sin(a*2+.41*i)*1.4:0);
     block(x,y,15-i*1.5,5,'#6e6370');L(gold,1,x-6+i*.66,y-3,x+6-i*.66,y-3.5)
    }
    const y=-31+sin(a*2+s)*2;
    shard(15,y+4,5,12,.47,gold,true);O(14,y,3,3,fire);W(14,y,10,10,glow+'a4');
    const strike=[14,y,10,y-6+3*sin(a*13),7,-28+2*sin(a*21+s),0,-40];
    L('#8d5422',2.8,...strike);L('#fff9ca',1.54,...strike);
    if(pulse>.61)L('#edfbff',1.04,10,y,16,-20+s,10,-16,15,-10,10,-5,16,1);
    L('#fdcc6d',.7,14,y,17,-26+sin(a*13),16,-21)
   });
   W(0,-37,11,11,glow+'9a');shard(0,-31,4,13,0,'#fec66a',false);
   if(full)sparks(glow,19,43,15,-9)
  }else{
   beyond(27,45,'#812357','void');
   for(let i=24;i>=0;i--){
    const b=i*.37,taper=.7+i*.67;
    O(cos(b+a*.7)*taper,-10+sin(b+a*.7)*taper,2.15,1.67,mix('#33162d','#983567',i/24))
   }
   sides(s=>{
    horn(25,9,29,-40,-1,-30,8,'#843b6e');
    horn(21,6,27,-32,-1,-30,3.9,'#c86095');
    horn(20,11,43,10,36,-15+3*sin(a*2+s),5,'#ba4e8a',3);
    for(let i=0;i<7;i++){
     const b=i*.247+.05,x=22*sin(b),y=-30+31*(1-cos(b));
     horn(x,y,x*.83,y+4, x*.73,-6+(y+6)*.67+1.7*sin(a*2+i),2.36,'#edd0ab')
    }
    horn(18,13,8,4,12,-6+sin(a*3)*2,3.9,bone);
   });
   O(0,-10,10,9,'#280f2d99');W(0,-10,12,9,hue+'76');O(0,-10,6.4,2.3+pulse,'#ffadd1');O(.73*sin(a),-10,1.3,3.2,'#380e38');O(-1,-11,.6,.67,silver)
  }
  return
 }
 // Fractures open along a shared fault line, with different exposed strata.
 const seam=({abyssal:'#c68afa',leyline:'#68eee5',hellion:'#ff7531'})[k],core=tone(seam,.75);
 const rock=({abyssal:'#58436a',leyline:'#47758d',hellion:'#63444a'})[k];
 contact(32,seam);
 const part=action?.rupture?1:ease(u*1.94);
 g.translate(0,10);g.scale(.12+.88*part,.2+.8*part);g.translate(0,-10);
 if(action?.rupture){g.save();g.globalAlpha*=ease((t-.46)/.97)}
 beyond(16,51,seam,'void');O(0,2,14,9,'#120f21');
 W(0,-14,15,34,seam+'b6');W(0,-11,3.8+pulse,32,core);
 if(action?.rupture)g.restore();
 sides(s=>{
  const tendon=k==='abyssal',crystal=k==='leyline';
  for(let i=0;i<8;i++){
   const f=i/7,x=21-17*f*f+(n()-.5)*4,y=10-6.3*i;
   const c=tone(rock,n()*.25-.11);
   const amt=action?.rupture?ease((t-.32-i*.102-(s===1?.06:0))/.46):1;
   const impact=sin(amt*PI);
   g.save();g.globalAlpha*=amt;
   at(x-(1-amt)*x*.67+impact*(3.5+i*.52),y+(1-amt)*(-y+15)-impact*5,-f*.74+impact*(i%2?.4:-.4),()=>{
    S([-7,1,-9,-5,-4,-12,5,-13,10,-5,7,3],shade(0,-7,9,9,c));
    S([-7,1,-9,-5,-4,-12,-2,-6],mix(c,seam,.51));S([-4,-12,5,-13,10,-5,-2,-6],tone(c,.12));
    L(seam,1.03,-7,1,-8,-5,-4,-12);if(full)L(core,.5,-6,-1,-8,-5);
    if(crystal)shard(4,-4,3,12+n()*8,.64,seam,true);
    else if(tendon)horn(7,0,14,-12,-2,-14,1.8,seam);
    else{
     L(hot,1,8,0,2,-6,5,-9,-3,-10);L(core,.63,6,-1,2,-6);
     const v=(a*.76+i*.27)%1;W(2+v*4,-6+v*6,4,4,hot)
    }
   })
   g.restore()
  }
  if(action?.rupture)g.globalAlpha*=ease((t-.86)/.76);
  if(tendon){
   for(let j=0;j<3;j++)A(19,4,10+sin(3*a+j)*8,-16+j*3,3,-37+j*4,seam,1.3-j*.24);
   A(12,7,24,23+3*sin(a),36,11,seam,1.1)
  }
  for(let j=0;j<5;j++){
   const f=(a*.3+j*.62+s+2)%1,x=6+6*sin(j*8+f),y=crystal?-10+9*sin(a+4*j):f*41-31;
   alpha(crystal?.86:sin(PI*f),()=>shard(x,y,1.95,4,a+j*6,crystal?core:rock))
  }
 });
 if(action?.rupture)g.globalAlpha*=ease((t-.4)/.66);
 O(0,10,16,3,'#171021ba');W(0,6,18,5,seam+'83');sparks(core,13,42,11,0,k==='abyssal')
}
return {paint,detail:draw}
})();
