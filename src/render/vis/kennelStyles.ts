// A keeper's shelter and feed share their stone, timber and metal stock.
// Choose by tileset first, then roll details independently per placement.
type Ctx = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
type Fixture = { kind:string; pos:{x:number;y:number}; radius:number; rot?:number };
export function kennelStyle(zone:string) {
  if (/^(hell|wasteland|grindfields|siegefront|durance|river_of_flame|cinderlands|char_reach|volcanic|abyssal_rift)/.test(zone)) return 'forge';
  if (/^(cavern|deepsea|depths|under|crypt|catacombs|ossuary|karst|rootway|grotto|barrow|gloam)/.test(zone)) return 'deep';
  if (/^(tundra|taiga|rime|glacier|snow|pinnacle)/.test(zone)) return 'frost';
  if (/^(desert|sand|dune|brine_flats|sepulcher)/.test(zone)) return 'dune';
  if (/^(forest|jungle|deepwood|grove|mire|swamp|marsh|heartwood)/.test(zone)) return 'bower';
  if (/^(metropolis|town|city|sewerworks|borough)/.test(zone)) return 'city';
  return 'farm';
}
export function kennelRoll(x:number,y:number) {
  const a=Math.imul(Math.round(x*8),0x7feb352d)^Math.imul(Math.round(y*8),0x846ca68b);
  const b=Math.imul(a^(a>>>16),0x45d9f3b);
  return ((b^(b>>>16))>>>0)%3;
}
export function keeperPiece(c:Ctx,zone:string,trough:boolean,roll:number,time:number) {
  const style=kennelStyle(zone),forge=style==='forge',deep=style==='deep',snow=style==='frost';
  const leaves=style==='bower',town=style==='city',tent=style==='dune';
  const oak=forge?'#584047':deep?'#585968':town?'#844c36':leaves?'#855133':'#a5693e';
  const edge=forge?'#e08752':deep?'#afb4b7':snow?'#b7cdd1':'#e7b071';
  const ink='#30212a',gold='#e5ad5a',iron='#605561',bone='#edd9a8';
  const {sin,cos,PI}=Math;
  let seed=701+roll*389;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  const gradient=(x:number,y:number,u:number,v:number,...cols:string[])=>{
    const g=c.createLinearGradient(x,y,u,v);
    cols.forEach((f,i)=>g.addColorStop(i/(cols.length-1),f));return g
  };
  function finish(f:Fill|null,s?:string,w=1){
    if(f){c.fillStyle=f;c.fill()}
    if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}
  }
  function poly(p:number[],f:Fill|null,s?:string,w=1){
    c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    if(f)c.closePath();finish(f,s,w)
  }
  function line(f:string,w:number,...p:number[]){poly(p,null,f,w)}
  function oval(x:number,y:number,r:number,h:number,f:Fill|null,s?:string,w=1,a=0){
    c.beginPath();c.ellipse(x,y,r,h,a,0,PI*2);finish(f,s,w)
  }
  function bar(x:number,y:number,u:number,v:number,w:number,f=oak){
    line(ink,w+1.8,x,y,u,v);line(f,w,x,y,u,v);
    const dx=y===v?0:-w*.25,dy=x===u?0:-w*.25;
    line(edge+'a4',.95,x+dx,y+dy,u+dx,v+dy)
  }
  function pin(x:number,y:number){oval(x,y,1.8,1.8,gold,ink,.88);oval(x-.38,y-.65,.63,.63,bone)}
  function block(x:number,y:number,w:number,h:number,f:string){
    poly([x,y+1,x+3,y,x+w,y,x+w,y+h-1,x+w-2,y+h+2,x,y+h],f,ink,.91);
    line(edge,.95,x+1,y+h-2,x+1,y+2,x+w-2,y+1)
  }
  function shard(x:number,y:number,r:number){
    poly([x-r,y+4,x-r*.92,y-r*.53,x+r*.26,y-r,x+r,y-3,x+r*.63,y+6],gradient(x-r,y-r,x+r,y,deep?'#98949b':'#735157',iron,ink),ink,.94);
    line(edge,.89,x-r*.87,y-1,x-r*.84,y-r*.48,x+r*.2,y-r+.62)
  }
  c.save();c.lineJoin=c.lineCap='round';
  const shadow=c.createRadialGradient(2,5,3,3,4,55);
  shadow.addColorStop(0,'#221623a3');shadow.addColorStop(1,'#21162400');
  c.save();c.scale(1,trough?.56:.93);oval(2,5,55,54,shadow);c.restore();
  for(let j=0;j<26;j++){
    const a=j*2.4;
    oval(cos(a)*(36+rand()*11),sin(a)*(trough?17:31)+5,rand()*3+.9,1.25,j%2?oak+'94':edge+'83',undefined,0,a)
  }
  if(trough){
    const stone=forge||deep||town;
    poly([-40,-13,-35,-18,34,-18,40,-12,38,16,31,20,-34,20,-40,15],oak,ink,1.18);
    const water=forge?['#501a28','#a83526','#fe8633']:deep?['#183242','#46818a','#91d3bf']:snow?['#31566d','#72acbf','#cdedf4']:['#284547','#488689','#71b9b0'];
    const grain=!forge&&!deep&&roll===2;
    poly([-35,-12,34,-12,34,10,-34,10],gradient(0,-12,0,11,...(grain?['#573721','#ac773a']:water)),ink);
    for(let i=0;i<(grain?57:8);i++){
      const x=rand()*54-28,y=rand()*14-8;
      if(grain)oval(x,y,2.8,1.55,i%2?bone:gold,undefined,0,i);
      else line(forge?'#ffd580':bone+'b9',1.1,x,y,x+4,y+sin(time*2+i),x+7,y-.7)
    }
    for(const y of [-15,13]){
      if(stone)for(let j=-2;j<=2;j++)block(j*15-7.5,y-3,15,6,j%2?iron:oak);
      else bar(-34,y,34,y,5)
    }
    for(const s of [-1,1]){
      bar(s*36,-13,s*36,14,6,stone?iron:oak);
      bar(s*25,11,s*25,18,4,iron);pin(s*25,13);
      if(forge||deep)shard(35*s,-4,8+roll*2);
      if(forge)line('#fe7e37',1.5,s*36,-12,s*33,-7,s*37,-4,s*35,-2);
      if(snow)oval(s*24,-15,12,3.8,'#eaf6fc');
      if(leaves)for(let i=0;i<4;i++)oval(s*(35+rand()*4),10+i,6,2,i%2?'#a4ab50':'#546837',undefined,0,i*.8);
      if(tent)line(bone,1.65,s*31,-13,s*31,15)
    }
    if(roll===1){bar(-9,-16,9,-16,4,iron);pin(0,-15);oval(0,2,6,2,null,bone+'89',1)}
    if(roll===2&&!grain)for(let i=0;i<5;i++)oval(i*5-10,3*sin(i+time),1+i*.32,1,null,edge,.9);
    if(town)for(let i=-2;i<=2;i++)pin(i*9,14);
    c.restore();return
  }
  poly([-37,-18,37,-18,37,29,-37,29],oak,ink,1.4);
  for(let i=-5;i<=5;i++)bar(i*6.7,-10,i*6.7,25,6.2);
  const w=16+roll*2;
  const mouth=gradient(0,-8,0,30,'#1d141e','#241a20',forge?'#d14621':deep?'#366865':'#70472c');
  poly([-w,29,-w,4,-w+5,-5,0,-10,w-5,-5,w,4,w,29],mouth,ink,1.3);
  for(const s of [-1,1]){
    const x=s*29;
    if(forge||deep||town){
      for(let i=0;i<4;i++)block(x-8,17-9*i,16,9,forge||deep?(i%2?iron:'#4c4350'):'#b48c71')
    }else{
      bar(s*22,-9,s*22,26,4);bar(s*36,-8,s*36,27,4);
      if(roll===1)bar(s*22,-4,s*36,17,3,iron)
    }
    block(x-10,24,20,6,iron);
    if(!tent&&s===(roll===1?-1:1)){
      oval(x,11,4,5,null,ink,2.65);oval(x,11,4,5,null,forge?edge:gold,1.32);pin(x,5)
    }
  }
  if(forge||deep){
    const crown=roll===2?9:roll===1?4:0;
    for(let i=-3;i<=3;i++){
      const x=i*10.3,y=-18+Math.abs(i)*4-crown*(1-Math.abs(i)/3);
      shard(x,y,13+rand()*5);
      if(forge&&i%2===0)line('#ff8745',1.53,x-5,y+2,x,y-4,x-2,y-9,x+3,y-12);
      if(deep&&i%2===0)for(let j=0;j<4;j++)oval(x+j*2,y+3+rand()*9,1.34,3.5,j%2?'#698f80':'#a2dfbd')
    }
    if(forge){
      for(const s of [-1,1]){
        poly([s*28,-17,s*(37+roll*2),-27,s*39,-40,s*43,-27,s*37,-12],gradient(0,-40,0,-15,bone,'#aa7857',iron),ink,1);
        for(let j=0;j<2+roll;j++)oval(s*23,-14+j*4,j%2?2.5:1.5,3.4,null,edge,1.28)
      }
      for(let i=0;i<5;i++)poly([i*7-18,-11,i*7-11,-11,i*7-15,i%2?-1:3],bone,ink,.85)
    }else for(let i=0;i<6;i++)shard(-35+i*14,-16+Math.abs(i-2)*2,6)
  }else if(tent){
    for(let j=-3;j<=3;j++){
      const x=10*j,y=-37+Math.abs(j)*4;
      poly([x-6,y,x+6,y-1,x*1.25+7,-3,x*1.25,2,x*1.25-7,-3],j%2?'#dbb277':['#ad5236','#397975','#84614c'][roll],ink,.7)
    }
    for(const s of [-1,1])line(bone,1.18,s*36,-24,s*46,25)
  }else{
    const tint=town?'#67616e':leaves?'#74513a':snow?'#736565':['#995e38','#884531','#8b6a48'][roll];
    const rise=roll===2?9:roll===1?5:0;
    for(let j=0;j<4;j++)for(let i=-4;i<=4;i++){
      const x=i*9.5-4.75,y=-35+j*8+Math.abs(i)*rise/4;
      block(x,y-1,9.6,10,(i+j)%3?tint:oak)
    }
    bar(-43,-2+rise,43,-2+rise,4,oak);
    if(town){block(22,-41,11,14,iron);block(20,-44,15,4,'#aa8365')}
    if(snow){
      for(let i=-4;i<=4;i++){
        oval(i*9,-30+Math.abs(i)*rise/4,10,8,'#d4e4ed');oval(i*9,-34+Math.abs(i)*rise/4,9,5,'#f2f9fc');
        if(i%2)poly([i*9,-4+rise,i*9+5,-4+rise,i*9+1,5+rise+rand()*5],'#bfe1ed',iron,.66)
      }
    }
    if(leaves)for(let j=0;j<42;j++){
      const x=rand()*69-35,y=-33+rand()*17;
      oval(x,y,8,3.7,j%3===0?'#b6af50':j%2?'#586a34':'#87954a','#35432c',.66,x*.03+.5)
    }
  }
  for(let i=0;i<24;i++){
    const x=rand()*34-17,y=rand()*9+19;
    line(i%2?edge:oak,1.23,x,y,x+rand()*7-3,y+rand()*4)
  }
  c.restore()
}
export function drawKeeper(c:Ctx,d:Fixture,zone:string,time:number){
  const trough=d.kind==='feeding_trough',scale=d.radius/(trough?41:44);
  c.save();c.translate(d.pos.x,d.pos.y);c.rotate(d.rot??0);c.scale(scale,scale);
  keeperPiece(c,zone,trough,kennelRoll(d.pos.x,d.pos.y),time);c.restore()
}
