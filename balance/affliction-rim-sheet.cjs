// A compact native-pixel inspection sheet. Read only the frame crops stored
// by the clip course. Never re-create the effect in the comparison page.
const fs=require('node:fs'),path=require('node:path'),{app,BrowserWindow}=require('electron');
const {makeTempDir}=require('../scripts/temp-dir.cjs');
const dir=path.join(__dirname,'reports','combat-popup-review');
app.setPath('userData',makeTempDir('hollow-affliction-check-'));
app.disableHardwareAcceleration();
async function sheet(rows,proof){
  const out=document.createElement('canvas'),c=out.getContext('2d');
  const ticks=rows[0]?.ticks;
  const w=ticks?106:proof?768:196,h=ticks?380:proof?432:372,cols=ticks?ticks.length:proof?1:6;
  out.width=w*cols;out.height=h*(ticks?rows.length:Math.ceil(rows.length/cols));
  c.fillStyle='#0e181a';c.fillRect(0,0,out.width,out.height);
  c.font='15px Georgia';c.fillStyle='#f8dfad';
  for(const [i,row] of rows.entries()){
    const x=i%cols*w,y=Math.floor(i/cols)*h;
    if(ticks){
      const {cols:stride,width,height}=row;
      const im=new Image();im.src=row.image;await im.decode();
      for(const [j,n] of ticks.entries()){
        const dx=w*j,dy=h*i;
        const sx=n%stride*width,sy=Math.floor(n/stride)*height;
        c.fillText(row.title+' '+(n/row.fps).toFixed(2),dx+6,dy+24,w-10);
        for(const right of [0,1]){
          c.drawImage(im,sx+(width-50)*right,sy+34,50,height-86,dx+2+right*51,dy+31,50,346);
        }
      }
      continue;
    }
    if(!proof)c.fillText(row.title,x+6,y+22,w-12);
    for(const [j,image] of row.images.entries()){
      const im=new Image();im.src=image;await im.decode();
      if(row.tile){
        const {index,cols,width,height}=row.tile;
        c.drawImage(im,index%cols*width,Math.floor(index/cols)*height,width,height,x,y,w,h);
      }else if(proof)c.drawImage(im,x,y);
      else c.drawImage(im,0,30,61,337,x+4+j*64,y+29,61,337);
    }
  }
  return out.toDataURL('image/png').split(',')[1];
}
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false});
  try {
    await win.loadURL('about:blank');
    const proof=process.argv.includes('--full');
    const only=process.argv.find(a=>a.startsWith('--case='))?.slice(7).split(',');
    const tick=Number(process.argv.find(a=>a.startsWith('--at='))?.slice(5));
    const ticks=process.argv.find(a=>a.startsWith('--timeline='))?.slice(11).split(',').map(Number);
    const rows=[];
    for(const {id,title} of require('./affliction-rim-review.cjs').cases){
      if(only&&!only.includes(id))continue;
      const f=path.join(dir,id+'.encounter.json');
      if(!fs.existsSync(f))continue;
      const {original,frames,motion,originalMotion}=JSON.parse(fs.readFileSync(f,'utf8'));
      if(ticks){
        if(ticks.length>16||ticks.some(n=>!Number.isInteger(n)||n<0||n>=motion.count))throw Error('Invalid sample list');
        rows.push({...originalMotion,title:'Before',ticks},{...motion,title:'After',ticks});break;
      }
      if(proof&&Number.isInteger(tick)){
        const {cols,width,height,count}=motion;
        if(tick<0||tick>=count)throw Error('Frame outside clip');
        rows.push({title,images:[motion.image],tile:{index:tick,cols,width,height}});
        break;
      }
      rows.push({title,images:proof?[frames[2].image]:[original.image,frames[1].image,frames[2].image]});
      if(proof||(!process.argv.includes('--pairs')&&rows.length===12))break;
    }
    if(!rows.length)throw Error('No captures');
    const result=await win.webContents.executeJavaScript('('+sheet.toString()+')('+JSON.stringify(rows)+','+proof+')');
    fs.writeFileSync(path.join(__dirname,'reports','gameplay-text-audit',proof?'rim-preview.png':'rim-materials.png'),Buffer.from(result,'base64'));
    console.log('Checked',rows.length,'encounters');
  }finally{win.destroy()}
}).then(()=>app.exit(0),e=>{console.error(e);app.exit(1)});
