import { hash01, mix, shade } from './color';

type Brush = CanvasRenderingContext2D;
function box(c: Brush, color: string, x: number, y: number, w: number, h: number): void {
  c.fillStyle = color; c.fillRect(x,y,w,h);
}
function stud(c: Brush, x: number, y: number, r = 1): void {
  c.fillStyle = '#332b29'; c.beginPath(); c.arc(x,y+.6,r+.3,0,Math.PI*2); c.fill();
  c.fillStyle = '#d7af6d'; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
}

/** Local x runs jamb to jamb, local y into the room. The collision slab is
 * 16 units thick. Only the metal shoes extend across the adjacent masonry. */
export function threshold(c: Brush, span: number, angle: number, dark: boolean, locked: boolean, seed: number): void {
  const half = span/2, pair = span >= 54;
  const heel = dark ? '#646570' : '#88664b', iron = dark ? '#383742' : '#433835';
  c.save();
  box(c,'rgba(18,12,19,.45)',-half,-10,span,21);
  box(c,shade(heel,-.36),-half,-8,span,16);
  for (let i = 0; i < span; i += 15) {
    const w = Math.min(15,span-i);
    box(c,heel,-half+i+.6,-7,w-1.2,14);
    box(c,shade(heel,.17),-half+i+.6,-7,w-1.2,1);
  }
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1);
    box(c,'#292327',half-2,-12,8,24);
    box(c,heel,half-1,-11,6,21);
    box(c,shade(heel,.36),half-1,-11,1,21);
    for (const t of [-11,6]) {
      box(c,'#3b3434',half-2,t,9,5.6);
      box(c,'#aa926d',half-2,t,9,1.1); stud(c,half+2,t+2.8,.9);
    }
    c.restore();
  }
  for (let leaf = 0; leaf < (pair?2:1); leaf++) {
    const w = pair ? half : span;
    c.save(); if (leaf) c.scale(-1,1);
    c.translate(-half+1,0); c.rotate(angle);
    box(c,'rgba(16,12,17,.42)',0,-6,w,17);
    box(c,'#312224',-1,-8,w,16);
    const count = Math.max(3,Math.round(w/7)), pitch = (w-1)/count;
    for (let j = 0; j < count; j++) {
      const col = mix(dark?'#60392b':'#794329',dark?'#a6653b':'#b87b46',hash01(seed,j+leaf*9));
      box(c,col,j*pitch,-7.5,pitch-.75,14);
      box(c,shade(col,.22),j*pitch,-7.5,.85,13);
      box(c,shade(col,-.28),j*pitch+pitch*.57,-4,.6,7);
    }
    for (const y of [-6,3]) {
      box(c,iron,-1,y,w,3.2); box(c,dark?'#a8a3a0':'#b8a285',0,y,w-2,.75);
      for (let x = 3; x < w-2; x+=8) stud(c,x,y+1.6,.67);
    }
    box(c,iron,1,-8,4,16); box(c,'#918272',1,-7,1,13);
    for (const y of [-5,4]) stud(c,3,y,1);
    const latch = w-(pair?6:8);
    box(c,iron,latch-2.6,-4.5,5.2,9);
    c.strokeStyle = '#d5a357'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(latch,.7,2.45,0,Math.PI*2); c.stroke(); stud(c,latch,-2);
    c.restore();
  }
  if (locked) {
    box(c,'#443126',-6,-6,12,12); box(c,'#d09a4d',-5,-5,10,10);
    box(c,'#392525',-1,-3,2,6); box(c,'#392525',-2,-3,4,3);
  }
  c.restore();
}

/** Hoops and diagonal battens on breakable actors, at their native radii. */
export function stores(c: Brush, r: number, round: boolean, seed: number): void {
  c.save(); c.scale(r/10,r/10);
  if (round) {
    c.beginPath(); c.arc(0,0,9.8,0,Math.PI*2); c.clip();
  }
  box(c,'#382923',-10,-10,20,20);
  for (let i=0; i<5; i++) {
    const x = i*4-10;
    box(c,mix('#815333','#b7864d',hash01(seed,i)),x,-10,3.4,20);
    box(c,'#c49459',x,-10,.68,19);
    box(c,'#75492f',x+2,hash01(i,seed)*9-9,.5,7);
  }
  if (round) {
    for (const [y,t,col,w] of [[0,8.2,'#393439',3.1],[-.6,8.5,'#b1a990',1],[-.2,6.5,'#d5a970',.7]] as const) {
      c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.arc(0,y,t,0,Math.PI*2); c.stroke();
    }
    stud(c,2,-3,1.7);
  } else {
    for (const a of [Math.PI/4,-Math.PI/4]) {
      c.save(); c.rotate(a); box(c,'#50321e',-11,-1.6,22,4);
      box(c,'#bf8546',-11,-1.6,22,2.9); box(c,'#e2bb83',-11,-1.6,22,.75); c.restore();
    }
    for(let i=0;i<4;i++){
      c.rotate(Math.PI/2); box(c,'#573923',-10,-10,20,2.6);
      box(c,'#c69257',-9,-9.5,16,1.5); box(c,'#49413e',-10,-10,4.6,4.6); stud(c,-8,-8,.93);
    }
  }
  c.restore();
}

/** A sealed urn is a single lidded vessel, unlike a group of open crocks. */
export function graveUrn(c: Brush, r: number, seed: number): void {
  c.save(); c.scale(r/15,r/15);
  const clay = mix('#84756b','#8b8a87',hash01(seed,23));
  const ring = (x: number,y: number,w: number,h: number,col: string) => {
    c.fillStyle=col; c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fill();
  };
  ring(1,6,12,9,'rgba(23,17,22,.42)');
  for(const s of [-1,1]){
    ring(s*10,-2,4.6,6,'#a28968'); ring(s*10,-2,3,4.2,'#30292b');
  }
  ring(0,3,10.9,11.5,'#4e4644'); ring(0,3,10.3,9.5,clay);
  ring(0,5,8.6,7.3,'#443b3e'); ring(0,3,8.6,7.4,'#bf985e');
  ring(0,1,10,8.5,clay); ring(-2,-.5,8,7,shade(clay,.2));
  ring(0,-4.5,8,6.6,'#493c39'); ring(0,-6,8.2,6,'#bc9767');
  ring(0,-6.6,7.2,5,shade(clay,-.23)); ring(-1,-7.5,6,3.9,clay);
  stud(c,0,-8.6,2.5);
  box(c,'#8d4231',-1.6,-2,3.2,9); ring(0,3.3,2.8,2.6,'#a04e38');
  ring(-.6,2.4,1.1,.8,'#dc9767'); c.restore();
}
