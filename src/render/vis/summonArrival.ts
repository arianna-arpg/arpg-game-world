import type { ArrivalMotif } from '../../data/worldMoments';
import { reinforcementArrivals } from './reinforcementArrivals';

const TAU=Math.PI*2;
const ease=(t:number)=>{
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
};

type Brush=CanvasRenderingContext2D;
function polygon(c:Brush, points:readonly number[], color:string, outline:string){
  c.beginPath();c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=outline;c.stroke();
}
function stroke(c:Brush,x:number,y:number,x2:number,y2:number,color:string,width:number){
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function oval(c:Brush,x:number,y:number,rx:number,ry:number,color:string,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=color;c.fill();
}

function pennants(c:Brush,age:number){
  c.scale(1.14,1.1);
  // Two ground stakes clear the ditch in succession. The split cloth catches up with each shaft.
  for(const side of [-1,1]){
    const u=ease((age-(side+1)*.055)/.51);
    if(!u)continue;
    c.save();c.translate(side*.60,.32);c.rotate(side*(.27-.13*u));c.scale(1,.14+.86*u);
    oval(c,0,.04,.28,.092,'#62432d');
    stroke(c,0,.04,0,-1.18,'#2f251f',.115);
    stroke(c,-.018,.02,-.018,-1.13,'#d2a16c',.044);
    c.lineWidth=.035;
    polygon(c,[-.09,-1.10,.008,-1.38,.10,-1.08,.02,-1.02],'#e9d9ad','#382d27');
    c.scale(side,1);
    const tip=.19+.40*ease((age-.1)/.49);
    polygon(c,[.02,-1.03,tip,-.96,tip-.15,-.82,tip+.01,-.73,.02,-.79],'#c15a43','#422722');
    stroke(c,.07,-.97,tip-.12,-.93,'#f1c173',.043);
    c.restore();
  }
}
function tracks(c:Brush,age:number){
  c.rotate(-.37);
  for(let i=0;i<4;i++){
    const side=i%2?1:-1, u=ease((age-i*.095)/.23);
    if(!u)continue;
    c.save();c.globalAlpha*=u;c.translate(side*(.64+.08*(i>>1)),.58-(i>>1)*.84+side*.09);
    c.rotate(side*.23);c.scale(.66+.34*u,.66+.34*u);
    oval(c,0,.05,.245,.19,'#c29c65');
    oval(c,.008,.007,.22,.16,'#4a392b');
    for(let j=-1;j<=1;j++){
      const y=-.19+.064*Math.abs(j);
      oval(c,j*.147,y,.072,.109,'#654e36',j*.33);
      stroke(c,j*.15,y-.09,j*.17,y-.20,'#e5c48a',.048);
    }
    c.restore();
  }
}
function lids(c:Brush,age:number){
  // Keep both halves on the ground. As they tip out, the deep cut is exposed between them.
  const u=ease(age/.64);
  c.rotate(-.29);
  oval(c,0,.06,.38+.24*u,.80,'#322e31');
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(.12+.45*u,0);c.rotate(u*.18);c.scale(1-.33*u,1);
    c.lineWidth=.065;
    polygon(c,[.02,-.83,.34,-.78,.53,-.54,.53,.69,.39,.79,0,.73,.10,.36,-.02,.13,.08,-.19],'#a49a89','#4a4341');
    stroke(c,.39,-.53,.39,.53,'#d9cfb3',.055);
    stroke(c,.19,-.42,.34,-.42,'#655c55',.055);
    stroke(c,.21,-.23,.33,-.23,'#655c55',.055);
    c.restore();
  }
  for(let i=0;i<3;i++){
    const y=.7+.16*i-.21*Math.sin(age*Math.PI);
    oval(c,(i-1)*.42,y,.095,.052,'#9e876b');
  }
}
function hinges(c:Brush,age:number){
  const open=ease(age/.7);
  c.rotate(-.24);c.scale(1.18,1.18);
  oval(c,0,0,.36,.25,'#493b2d');oval(c,0,-.025,.26,.16,'#e1b366');
  stroke(c,-.17,0,.17,0,'#f5d18b',.07);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(.24+.48*open,0);c.scale(.48+.52*open,1);
    c.lineWidth=.06;
    polygon(c,[0,-.74,.22,-.61,.33,-.31,.35,.44,.18,.7,-.02,.76,.12,.39,.12,-.39],'#93a8b2','#283036');
    for(let i=0;i<3;i++){
      const y=(i-1)*.34;
      polygon(c,[.16,y-.12,-.17,y-.07,.13,y+.10],'#fff0c9','#323c40');
    }
    stroke(c,.26,-.33,.27,.36,'#d8edf0',.056);
    oval(c,.085,.61,.11,.10,'#efc87e');c.restore();
  }
}

function graveFingers(c:Brush,age:number){
  const lift=ease(age/.55);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(.58,.12);
    oval(c,.05,.30,.37,.10,'#4d4644');
    for(let j=0;j<3;j++){
      const x=-.15+j*.16,h=lift*(j===1?.74:.53);
      stroke(c,x,.29,x+.09,.29-h,'#756d66',.12);
      stroke(c,x-.016,.24,x+.073,.29-h,'#e5d7b6',.072);
      oval(c,x+.09,.28-h,.067,.072,'#f4e7ce');
      stroke(c,x+.09,.28-h,x+.17,.29-h+.12*lift,'#dbc7a7',.068);
    }
    c.restore();
  }
}

function oozeLobes(c:Brush,age:number){
  // Pull a thin wet neck between two budding lobes, then let it snap and retract.
  const part=ease(age/.70), gap=.17+part*.58, neck=(1-ease(age/.59))*.17;
  c.rotate(-.37);
  if(neck>.004){
    c.fillStyle='#d18c84';c.beginPath();c.moveTo(-gap,-.19);
    c.bezierCurveTo(-gap*.4,-neck,0,-neck+.04,gap,-.15);c.lineTo(gap,.19);
    c.bezierCurveTo(gap*.3,neck+.06,-gap*.3,neck,-gap,.21);c.closePath();c.fill();
    stroke(c,-gap*.72,-.045,gap*.64,.035,'#f4c5a4',Math.max(.025,neck*.39));
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(gap,-.10*side);
    c.rotate(.24*side);c.beginPath();c.moveTo(-.42+.17*part,.03);
    c.bezierCurveTo(-.09,-.13,-.01,-.49,.21,-.36);
    c.bezierCurveTo(.37,-.37,.44,-.17,.35,-.02);
    c.bezierCurveTo(.50,.23,.22,.39,.04,.31);
    c.quadraticCurveTo(-.14,.27,-.42+.17*part,.03);c.closePath();
    c.fillStyle='#b76572';c.fill();c.lineWidth=.055;c.strokeStyle='#573248';c.stroke();
    c.beginPath();c.moveTo(-.24,.06);c.quadraticCurveTo(.02,-.01,.15,-.22);
    c.lineWidth=.055;c.strokeStyle='#f4bfae';c.stroke();
    const loose=ease((age-.50)/.22);
    if(loose){c.globalAlpha*=loose;oval(c,-.38-.08*part,.16,.08,.047,'#df9891',.52);}
    c.restore();
  }
}

function batWingbeats(c:Brush,age:number){
  // Two fading wingtip trails outside the real bat. Each sweeps out from the shoulder.
  for(let beat=0;beat<2;beat++){
    const t=Math.min(1,Math.max(0,(age-.27*beat)/.62)),reach=ease(t);
    if(t<=0||t>=1)continue;
    c.save();c.globalAlpha*=Math.sin(t*Math.PI);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const x=.52+.68*reach,y=.12-.58*reach+.19*beat;
      c.beginPath();c.moveTo(.36,.24+.11*beat);
      c.quadraticCurveTo(.77,.28,x+.19,y-.20);
      c.quadraticCurveTo(x+.13,y+.14,x-.02,y+.20);
      c.quadraticCurveTo(.69,.42,.36,.24+.11*beat);
      c.fillStyle='#a44763';c.fill();
      c.beginPath();c.moveTo(.52,.23+.11*beat);c.quadraticCurveTo(.86,.21,x+.16,y-.15);
      c.lineWidth=.066;c.strokeStyle='#f7b6bf';c.stroke();
      c.restore();
    }
    c.restore();
  }
}

function slagFissure(c:Brush,age:number){
  const open=ease(age/.29)*(1-ease((age-.47)/.49));
  c.rotate(-.28);
  // A stationary imp covers the middle of its seam. Let the glowing fork break out on both sides.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(.57,.05);c.scale(open,open);
    c.beginPath();c.moveTo(0,0);c.lineTo(.39,-.14);c.lineTo(.56,-.04);c.lineTo(1.10,-.36);
    c.lineTo(.60,.085);c.lineTo(.42,-.015);c.lineTo(.04,.14);c.closePath();
    c.fillStyle='#ffad57';c.fill();c.lineWidth=.055;c.strokeStyle='#70382f';c.stroke();
    stroke(c,.57,.02,.83,-.14,'#ffebaa',.049);
    stroke(c,.67,-.04,.85,.13,'#ec8a48',.055);c.restore();
  }
  c.save();c.scale(1,.12+.88*open);
  c.lineWidth=.047;
  polygon(c,[-1.06,0,-.69,-.31,-.31,-.21,-.11,-.36,.21,-.23,.47,-.29,.97,-.09,.59,.11,.32,.25,.01,.21,-.32,.32,-.61,.17],'#543039','#34262c');
  polygon(c,[-.94,.025,-.57,-.16,-.29,-.09,-.04,-.21,.25,-.08,.66,-.14,.89,-.09,.39,.12,.13,.10,-.28,.20,-.51,.08],'#f08542','#7c4340');
  stroke(c,-.41,.06,.18,-.04,'#fff1ac',.065);c.restore();
  for(let i=0;i<3;i++){
    const u=ease((age-.08*i)/.77),side=i%2?-1:1;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    oval(c,side*(.76+.20*i+.22*u),-.1-u*(.39+.07*i),.065,.095,'#ffd888',side*.42);c.restore();
  }
}

function myceliumBud(c:Brush,age:number){
  const grow=ease(age/.65);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.rotate(side*.13);
    c.lineWidth=.055;
    polygon(c,[-.12,.16,.03,-.19,.16,-.05,.28,-.21,.44,.15,.28,.34,.02,.34],'#a87651','#604d40');
    c.translate(.20,.14);c.scale(.12+.88*grow,.35+.65*grow);
    c.strokeStyle='#f4dab1';c.lineWidth=.084;
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.30,.07,.40,-.39,.82,-.26);c.quadraticCurveTo(.93,-.23,1.03,-.43);c.stroke();
    c.lineWidth=.057;
    c.beginPath();c.moveTo(.38,-.16);c.quadraticCurveTo(.48,-.38,.41,-.57);
    c.moveTo(.65,-.27);c.quadraticCurveTo(.75,-.12,.91,-.06);c.stroke();
    oval(c,.42,-.58,.061,.043,'#f6dfa1',.28);
    c.restore();
  }
}

function gorerHoof(c:Brush,age:number){
  const press=ease(age/.30);
  c.rotate(-.31);c.scale(.78+.22*press,.88+.12*press);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(.08+.06*press,0);
    c.beginPath();c.moveTo(.07,-.75);c.bezierCurveTo(.52,-.54,.69,.04,.47,.37);
    c.bezierCurveTo(.35,.52,.12,.49,.045,.28);c.quadraticCurveTo(-.01,-.20,.07,-.75);
    c.fillStyle='#533e32';c.fill();c.lineWidth=.072;c.strokeStyle='#c99c6b';c.stroke();
    oval(c,.31,.64,.13,.089,'#6b4b37',-.36);
    const scatter=ease((age-.08)/.63);
    oval(c,.52+scatter*.40,.21-scatter*.20,.118,.065,'#aa855a',-.55);
    c.restore();
  }
}

function scabbardDraw(c:Brush,age:number){
  const draw=ease(age/.50);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.rotate(.49);c.translate(.05,.08);
    c.lineWidth=.056;
    polygon(c,[-.14,.04,-.11,.50,-.02,.87,.11,.48,.16,.03],'#424852','#242a32');
    stroke(c,-.17,.05,.18,.05,'#ceb179',.12);
    c.beginPath();c.moveTo(-.065,-.01);c.lineTo(-.035,-.19-draw*.88);
    c.lineTo(.08,-.02);c.closePath();c.fillStyle='#b5d1dc';c.fill();
    stroke(c,-.035,-.04,-.034,-.18-draw*.80,'#f4f5e4',.036);c.restore();
  }
}

function gauntletClasp(c:Brush,age:number){
  const open=ease(age/.46);
  c.rotate(-.24);
  c.scale(1.26,1.12);
  stroke(c,-.59,.29,.59,.29,'#493e37',.19);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*(.21+.14*open),y=-.15-Math.sin((i+1)*Math.PI/5)*.20*open;
    c.save();c.translate(x,y);c.rotate((i-1.5)*.10*open);c.lineWidth=.055;
    polygon(c,[-.15,.42,-.17,.04,-.12,-.23,.07,-.29,.17,-.18,.14,.34],'#b88f5a','#4f433f');
    stroke(c,-.10,-.07,.09,-.11,'#f6d895',.062);
    oval(c,.01,.23,.05,.05,'#595754');c.restore();
  }
}

function hobnailMuster(c:Brush,age:number){
  // Heel first, then the hobnailed forefoot. Stagger the two steps.
  c.rotate(-.32);
  for(const side of [-1,1]){
    const plant=ease((age-(side+1)*.048)/.36);
    if(!plant)continue;
    c.save();c.globalAlpha*=plant;c.translate(side*.64,side*.21);c.rotate(side*.18);
    c.scale(.88+.12*plant,.74+.26*plant);c.lineWidth=.055;
    c.beginPath();c.moveTo(-.24,.14);c.bezierCurveTo(-.20,-.04,-.42,-.30,-.22,-.51);
    c.bezierCurveTo(.02,-.74,.31,-.58,.30,-.32);c.quadraticCurveTo(.33,-.07,.15,.12);
    c.quadraticCurveTo(-.05,.06,-.14,.19);c.closePath();c.fillStyle='#584638';c.fill();
    c.strokeStyle='#a78a62';c.stroke();
    polygon(c,[-.21,.24,.12,.18,.19,.41,.08,.52,-.17,.53,-.25,.41],'#493c35','#a78a62');
    for(const [x,y] of [[-.17,-.31],[-.06,-.47],[.14,-.41],[.17,-.22],[-.12,.34],[.05,.32]]){
      oval(c,x,y,.038,.044,'#c8aa7b');
    }
    stroke(c,-.14,-.12,.12,-.17,'#b0956f',.054);
    c.restore();
  }
}

function prowlerScrapes(c:Brush,age:number){
  const rake=ease(age/.48);
  c.rotate(-.54);
  for(let i=-1;i<=1;i++){
    const x=i*.31,tip=-.16-rake*(.87-.15*Math.abs(i));
    c.beginPath();c.moveTo(x-.12,.64);c.quadraticCurveTo(x-.25,.22,x+.06,tip);
    c.quadraticCurveTo(x+.16,tip-.12,x+.22,tip-.14);c.quadraticCurveTo(x+.006,-.02,x-.025,.47);
    c.closePath();c.fillStyle='#46392d';c.fill();
    c.beginPath();c.moveTo(x-.105,.53);c.quadraticCurveTo(x-.20,.29,x-.095,.01);
    c.moveTo(x-.062,-.12);c.quadraticCurveTo(x+.02,tip+.10,x+.17,tip-.06);
    c.strokeStyle='#b99a71';c.lineWidth=.055;c.stroke();
    oval(c,x+.19+Math.abs(i)*.06,tip-.09*rake,.08,.052,'#bca27a',-.6);
    oval(c,x+.28,tip+.065,.051,.037,'#8a7057',.4);
  }
}

function workerGallery(c:Brush,age:number){
  const lift=ease(age/.48);
  c.rotate(-.32);
  oval(c,0,.08,.48+.25*lift,.10+.30*lift,'#42352b');
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let i=0;i<3;i++){
      const x=.35+lift*(.16+i*.26),y=.24-.20*i;
      c.lineWidth=.055;
      polygon(c,[x-.14,y,x-.09,y-.22,x+.10,y-.28,x+.27,y-.14,x+.22,y+.07,x+.02,y+.13],
        ['#ac8161','#b79264','#c3a476'][i],'#654e3c');
    }
    const roll=ease((age-.15)/.59);
    oval(c,.67+.67*roll,.48+.10*roll,.12,.089,'#c69a6e',roll);
    c.restore();
  }
}

function soldierSuture(c:Brush,age:number){
  const split=ease(age/.55);
  c.rotate(.29);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(.12+split*.55,0);c.rotate(split*.18);c.lineWidth=.06;
    polygon(c,[-.05,-.88,.26,-.68,.46,-.41,.51,.24,.24,.75,-.04,.90,.14,.37,-.13,.23,.05,-.04,-.16,-.25,.07,-.43],
      '#63483b','#372f31');
    stroke(c,.11,-.69,.31,-.42,'#f0c184',.10);
    stroke(c,.36,-.27,.33,.20,'#d5a366',.086);
    stroke(c,.24,.36,.13,.63,'#b58758',.072);c.restore();
  }
}

function lanternWings(c:Brush,age:number){
  // Quiet, local wingbeats on the individual firefly. It has no contact damage.
  c.rotate(-Math.PI/2);
  const wake=ease(age/.32),beat=Math.sin(age*Math.PI*2.4);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.rotate(-.18-.23*beat);
    c.globalAlpha*=.83*wake;
    c.beginPath();c.moveTo(.16,.06);c.bezierCurveTo(.47,-.34,.94,-.82,1.25,-.55);
    c.bezierCurveTo(1.19,-.21,.75,.08,.16,.06);c.closePath();
    c.fillStyle='#779d89';c.fill();c.lineWidth=.072;c.strokeStyle='#d0e6c2';c.stroke();
    stroke(c,.24,.025,.94,-.41,'#accfb4',.064);c.restore();
  }
  // The live glimmerling supplies the light between the wings.
}

function shrikeSlipstream(c:Brush,age:number){
  const stretch=ease(age/.47);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    for(let i=0;i<2;i++){
      const y=.54+i*.19,tail=-.58-stretch*(.82-.23*i);
      c.beginPath();c.moveTo(.24,y);c.bezierCurveTo(-.18,y+.31,-.48,y+.29,tail,y+.14);
      c.quadraticCurveTo(tail+.22,y+.30,tail+.49,y+.28);
      c.quadraticCurveTo(-.12,y+.47,.24,y);c.closePath();c.fillStyle=i?'#b9cfda':'#dce9e6';c.fill();
    }
    c.restore();
  }
}

function rookeryDown(c:Brush,age:number){
  shrikeSlipstream(c,age);
  // Keep the shrike's flight signature. Down from the rookery tumbles out between the two wakes.
  for(let i=0;i<3;i++){
    const drift=ease((age-i*.075)/.72);
    c.save();
    c.translate(-.29-drift*(.53+i*.23), (i-1)*.21 + drift*drift*.20);
    c.rotate((i-1)*.72+drift*(i%2?-.92:.76));
    c.beginPath();c.moveTo(.12,0);c.quadraticCurveTo(-.02,-.19,-.31,-.13);
    c.lineTo(-.24,-.06);c.lineTo(-.42,-.05);c.quadraticCurveTo(-.32,.17,-.10,.105);
    c.quadraticCurveTo(.01,.09,.12,0);c.closePath();c.fillStyle='#b9a995';c.fill();
    stroke(c,-.37,.01,.14,-.025,'#665f5a',.036);c.restore();
  }
}

function cometBrush(c:Brush,age:number){
  const reach=ease(age/.53),tail=-.56-1.18*reach;
  c.beginPath();c.moveTo(-.26,-.22);c.quadraticCurveTo(-.66,-.49,tail,-.10);
  c.quadraticCurveTo(tail+.60,-.17,-.47,.077);c.quadraticCurveTo(-.24,.04,-.26,-.22);c.closePath();
  c.fillStyle='#826caf';c.fill();
  c.beginPath();c.moveTo(-.33,-.13);c.quadraticCurveTo(-.78,-.30,tail+.12,-.13);
  c.strokeStyle='#e5c4ef';c.lineWidth=.079;c.stroke();
  for(let i=0;i<3;i++){
    const u=ease((age-i*.07)/.79);
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    const x=-.62-u*(.92+.12*i),y=.06+(i-1)*.16;
    c.lineWidth=.025;
    polygon(c,[x-.11,y,x-.018,y-.065,x,y-.14,x+.03,y-.03,x+.10,y,x+.015,y+.045,x,y+.11,x-.025,y+.025],'#f7e0af','#a083a9');
    c.restore();
  }
}

function miragePleats(c:Brush,age:number){
  const join=ease(age/.66),shimmer=Math.sin(age*Math.PI*2)*.045;
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(0,.48-.34*join);
    c.beginPath();c.moveTo(.41,.11);c.bezierCurveTo(.13,.19,-.10,.47+shimmer,-.35,.39);
    c.quadraticCurveTo(-.63,.42,-.92,.65);c.lineTo(-.69,.23);
    c.quadraticCurveTo(-.42,.04,-.23,.16);c.quadraticCurveTo(.01,.23,.41,.11);c.closePath();
    c.fillStyle='#c9a477';c.fill();c.strokeStyle='#786658';c.lineWidth=.044;c.stroke();
    c.beginPath();c.moveTo(.15,.20);c.quadraticCurveTo(-.10,.36,-.32,.27);c.quadraticCurveTo(-.59,.22,-.79,.49);
    c.lineWidth=.055;c.strokeStyle='#ffebba';c.stroke();c.restore();
  }
}

function lancerVanes(c:Brush,age:number){
  const spread=ease(age/.44);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(.12,.37);c.rotate(-spread*.49);
    c.lineWidth=.06;
    polygon(c,[.12,0,-.02,.28,-.30,.46,-1.02,.52,-.85,.27,-.28,.09],'#bf8745','#634c37');
    stroke(c,-.09,.24,-.87,.45,'#efca83',.069);
    stroke(c,-.37,.25,-.40,.43,'#755035',.052);stroke(c,-.62,.33,-.64,.46,'#755035',.049);
    c.restore();
  }
}

function sandFault(c:Brush,age:number){
  const part=ease(age/.43),slip=ease((age-.12)/.66);
  c.rotate(-.38);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(.22+.23*part,(side-1)*.11);
    // Separate slumps of thrown sand leave an irregular open trench between them.
    c.beginPath();c.moveTo(.02,-.59);c.quadraticCurveTo(.42,-.55,.46,-.28);
    c.quadraticCurveTo(.77,-.08,.86,.12);c.lineTo(.65,.11);c.quadraticCurveTo(.78,.37,.91,.43);
    c.quadraticCurveTo(.30,.53,.15,.30);c.quadraticCurveTo(.34,.18,.13,.02);
    c.quadraticCurveTo(.21,-.18,.02,-.59);c.closePath();c.fillStyle='#a48154';c.fill();
    c.lineWidth=.049;c.strokeStyle='#63503b';c.stroke();
    for(let i=0;i<3;i++){
      const x=.15+i*.075,y=-.40+i*.30;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.12,y+.10,x+.30,y+.11);
      c.strokeStyle=i===1?'#edd4a0':'#c9ac7d';c.lineWidth=.06;c.stroke();
      oval(c,.56+slip*(.18+.16*i),y+slip*.07,.085-i*.014,.048,'#c7a375',i*.27);
    }
    c.restore();
  }
}

function spitterSpectacles(c:Brush,age:number){
  const flare=ease(age/.49);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(.04,.38);c.scale(1,.30+.70*flare);
    c.beginPath();c.moveTo(.36,-.08);c.bezierCurveTo(.65,.18,.58,.47,.25,.62);
    c.bezierCurveTo(-.08,.74,-.40,.52,-.65,.32);c.quadraticCurveTo(-.26,.38,.07,-.08);c.closePath();
    c.fillStyle='#647d63';c.fill();c.lineWidth=.054;c.strokeStyle='#354b44';c.stroke();
    oval(c,.08,.37,.19,.145,'#dbcf9d',-.2);oval(c,.09,.375,.104,.081,'#394a44',-.2);
    stroke(c,.16,.33,.38,.23,'#e3d3a5',.06);c.restore();
  }
}

const arrivals:Record<Exclude<ArrivalMotif,keyof typeof reinforcementArrivals>,(ctx:Brush,age:number)=>void>={
  shrikeSlipstream,rookeryDown,cometBrush,miragePleats,lancerVanes,sandFault,spitterSpectacles,
  pennants,tracks,lids,hinges,graveFingers,oozeLobes,batWingbeats,
  hobnailMuster,prowlerScrapes,workerGallery,soldierSuture,lanternWings,
  slagFissure,myceliumBud,gorerHoof,scabbardDraw,gauntletClasp,
};
function isReinforcement(motif: ArrivalMotif): motif is keyof typeof reinforcementArrivals {
  return Object.hasOwn(reinforcementArrivals, motif);
}
export function drawSummonArrival(ctx:Brush,motif:ArrivalMotif,radius:number,seed:number,age:number,entryOpacity=0):void{
  ctx.save();
  ctx.globalAlpha*=(entryOpacity+(1-entryOpacity)*ease(age/.15))*ease((1-age)/.32);
  ctx.rotate(Math.sin(seed)*.18);
  ctx.scale(radius,radius);
  if (isReinforcement(motif)) {
    ctx.scale(1/16,1/16);
    reinforcementArrivals[motif](ctx,age);
  } else {
    arrivals[motif](ctx,age);
  }
  ctx.restore();
}
