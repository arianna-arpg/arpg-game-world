import type { SkillIcon } from './skillIconArt';

export const SKILL_ICON_VIEW = {
  background:'#111820', ink:'#f4ebd7', rim:'#070c12',
  tintAlpha:.16, lineWidth:1.35, rimWidth:.8, maxBakeSize:192, cacheLimit:384,
};

export const escapeIconValue=(value:string)=>value.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));

/** Shared by game markup and the website's lightweight drawing module. */
export function drawingSvg(icon: SkillIcon, color: string, size: number): string {
  const c = SKILL_ICON_VIEW;
  const tint=escapeIconValue(color),ink=escapeIconValue(c.ink),rim=escapeIconValue(c.rim);
  const layers=icon.layers.map(layer=>{
    const d=escapeIconValue(layer.path),fill=layer.fill==='tint'?tint:layer.fill==='ink'?ink:layer.fill==='shade'?rim:'none';
    const width=layer.width??c.lineWidth;
    return '<g'+(layer.transform?' transform="matrix('+layer.transform.join(' ')+')"':'')+'><path d="'+d+'" fill="'+fill+'"/>'
      +(layer.stroke?'<path d="'+d+'" fill="none" stroke="'+rim+'" stroke-width="'+(width+c.rimWidth)+'"/>'
        +'<path d="'+d+'" fill="none" stroke="'+(layer.stroke==='tint'?tint:layer.stroke==='shade'?rim:ink)+'" stroke-width="'+width+'"/>':'')+'</g>';
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size
    +'" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="display:block;flex:none;pointer-events:none"'
    +' stroke-linecap="round" stroke-linejoin="round"><rect width="24" height="24" fill="'+escapeIconValue(c.background)
    +'"/><rect width="24" height="24" fill="'+tint+'" opacity="'+c.tintAlpha+'"/>'+layers+'</svg>';
}
