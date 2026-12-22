import { TOWN_PORTAL_CFG } from '../data/townportals';
import type { World } from '../engine/world';
import { keyDisplay, type Settings } from '../meta/settings';
import { PASSAGE_STYLES, type PortalRefusalStamp } from '../data/passageArt';
import { paintPassage } from '../render/vis/passage';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { iconSvg } from './icons';
import { PORTAL_BUTTON_CFG, portalButtonVisible } from './portalConfig';
import { uiScaleNow } from './uiScale';
import { Z_LADDER } from './zorder';

/** A small independent HUD control. Size is authored in the portal config
 *  so moving it does not touch travel or the skill definition; its SEAT is
 *  the player's (Settings.portalButton.anchor over ui/portalConfig.ts
 *  PORTAL_ANCHORS): 'beside' joins the Menu's adjacent controls; 'menu'
 *  stacks it over the Menu button's live rect —
 *  drawn == seated, so a dragged Menu carries it — 'right' is the classic
 *  corner. `menuRect` is the bar's own read; null (no bar drawn) falls back
 *  to the corner so the button never vanishes with its anchor. */
export class PortalButton {
  readonly element = document.createElement('button');
  private lastVisible: boolean | null = null;
  private lastParent: HTMLElement | null = null;
  private lastDisabled: boolean | null = null;
  private lastHint: string | null = null;
  private lastPortalBind = '\0';
  private cachedReadyHint = '';
  private refusalCanvas?: HTMLCanvasElement;
  private lastFeedbackTime=-1;
  private lastFeedbackStamp?: PortalRefusalStamp;
  private lastSize = -1;
  private lastSeatInput = '';
  private lastSeatApplied = '';

  constructor(private world: () => World, private settings: () => Settings,
    private menuRect: () => { x: number; y: number; w: number; h: number } | null = () => null,
    private menuControls: () => HTMLElement | null = () => null) {
    const b = this.element;
    b.id = 'town-portal-button'; b.setAttribute('aria-label', 'Cast Town Portal');
    b.innerHTML = iconSvg('portal');
    Object.assign(b.style, { position: 'fixed', display: 'none', zIndex: String(Z_LADDER.menubar),
      background: '#171c2c', color: TOWN_PORTAL_CFG.color, border: `1px solid ${TOWN_PORTAL_CFG.color}`,
      borderRadius: '6px', cursor: 'var(--cursor-point, pointer)' });
    b.addEventListener('click', () => this.world().requestMeta({ t: 'townPortal' }));
    document.body.append(b);
    this.lastParent = document.body;
    this.lastVisible = false;
  }
  /** Mount and size before the Menu measures its complete control row. */
  sync(running: boolean, blocking: boolean): void {
    const b = this.element, c = TOWN_PORTAL_CFG.button;
    const s = this.settings();
    const options = s.portalButton;
    const visible = portalButtonVisible(options.visibility, running, blocking);
    const parent = (options.anchor === 'beside' ? this.menuControls() : null) ?? document.body;
    const parentChanged = this.lastParent !== parent || b.parentElement !== parent;
    if (b.parentElement !== parent) parent.appendChild(b);
    if (parentChanged || visible !== this.lastVisible || c.size !== this.lastSize) {
      this.lastParent = parent;
      this.lastVisible = visible;
      this.lastSize = c.size;
      this.lastSeatInput = '';
      this.lastSeatApplied = '';
      b.style.display = visible ? 'grid' : 'none';
      if (parent === document.body) {
        Object.assign(b.style, { position: 'fixed', flexShrink: '0',
          width: `${c.size}px`, height: `${c.size}px`, placeItems: 'center' });
      } else {
        Object.assign(b.style, { position: 'relative', transform: '', transformOrigin: '',
          left: 'auto', top: 'auto', right: 'auto', bottom: 'auto', flexShrink: '0',
          width: `${c.size}px`, height: `${c.size}px`, placeItems: 'center' });
      }
    }
    if(!visible){this.paintRefusal(undefined,0);return;}
    const world=this.world();
    let stamp=world.localSeat?.actor.portalRefusal;
    for(const seat of world.seats){
      const guest=seat.couch && seat.actor.portalRefusal;
      if(guest && (!stamp || guest.at>stamp.at))stamp=guest;
    }
    this.paintRefusal(stamp,world.time);
    const reason = world.townPortalRefusal();
    const disabled = !!reason;
    if (disabled !== this.lastDisabled) {
      this.lastDisabled = disabled;
      b.setAttribute('aria-disabled',String(disabled));
      const face=b.querySelector('svg');
      if(face)face.style.opacity=disabled?'0.45':'1';
    }
    let hint: string;
    if (reason) {
      hint = reason;
    } else {
      const bind = s.keybinds.townPortal;
      if (bind !== this.lastPortalBind) {
        this.lastPortalBind = bind;
        this.cachedReadyHint = `Town Portal (${keyDisplay(bind)}) — cast, then linger at the portal`;
      }
      hint = this.cachedReadyHint;
    }
    if (hint !== this.lastHint) {
      this.lastHint = hint;
      b.dataset.uiHint = hint;
    }
  }

  /** The feedback belongs to the actual button, including when the menu is dragged. */
  private paintRefusal(stamp:PortalRefusalStamp|undefined,now:number):void {
    const button=this.element,style=stamp && PASSAGE_STYLES[stamp.form];
    const age=stamp?now-stamp.at:0;
    if(!stamp||!style||age<0||age>=style.seconds){
      if(this.refusalCanvas){this.refusalCanvas.remove();this.refusalCanvas=undefined;button.style.translate='';}
      this.lastFeedbackStamp=undefined;
      return;
    }
    if(this.refusalCanvas&&this.lastFeedbackStamp===stamp&&this.lastFeedbackTime===now)return;
    this.lastFeedbackStamp=stamp;this.lastFeedbackTime=now;
    const size=48,pixels=window.devicePixelRatio||1;
    const canvas=this.refusalCanvas??document.createElement('canvas');
    if(!this.refusalCanvas){
      this.refusalCanvas=canvas;canvas.width=canvas.height=Math.round(size*pixels);
      canvas.setAttribute('aria-hidden','true');
      Object.assign(canvas.style,{position:'absolute',left:'50%',transform:'translateX(-50%)',width:size+'px',height:size+'px',pointerEvents:'none'});
      button.appendChild(canvas);
    }
    const rect=button.getBoundingClientRect();
    canvas.style.bottom=rect.top>=size?'calc(100% - 5px)':'auto';
    canvas.style.top=rect.top>=size?'auto':'calc(100% - 5px)';
    canvas.dataset.portalBlock=stamp.form;
    const recoil=refusalShakeX(age);button.style.translate=recoil?recoil+'px 0':'';
    const c=canvas.getContext('2d');if(!c)return;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    c.setTransform(pixels*1.5,0,0,pixels*1.5,canvas.width/2,canvas.height/2);
    paintPassage(c,{pos:{x:0,y:0},radius:20,color:style.color,life:style.seconds-age,maxLife:style.seconds},age/style.seconds,stamp.form);
  }

  /** Independent anchors read the Menu's final position after its sync. */
  seat(): void {
    const b = this.element, c = TOWN_PORTAL_CFG.button;
    if (!this.lastVisible || b.parentElement !== document.body) return;
    const anchor = this.settings().portalButton.anchor;
    const m = anchor === 'menu' ? this.menuRect() : null;
    const scale = uiScaleNow();
    const vw = window.innerWidth, vh = window.innerHeight;
    const inputKey = m
      ? `m|${anchor}|${scale}|${m.x}|${m.y}|${m.w}|${m.h}|${vw}|${vh}|${c.size}`
      : `c|${anchor}|${scale}|${vw}|${vh}|${c.size}`;
    if (inputKey === this.lastSeatInput) return;
    this.lastSeatInput = inputKey;
    const xform = scale !== 1 ? `scale(${scale})` : '';
    if (m) {
      // ABOVE THE MENU: centred over the glyph button, a gap above it, in
      // screen px; transform: scale grows the drawn box from top-left without
      // multiplying left/top, while THE KEEP holds the scaled box on screen.
      const k = PORTAL_BUTTON_CFG.keepPx;
      const sz = c.size * scale;
      const gap = PORTAL_BUTTON_CFG.menuGapPx * scale;
      const left = Math.round(Math.max(k, Math.min(m.x + (m.w - sz) / 2, vw - sz - k)));
      const top = Math.round(Math.max(k, m.y - gap - sz));
      const applied = `m:${left}:${top}:${c.size}:${scale}`;
      if (applied === this.lastSeatApplied) return;
      this.lastSeatApplied = applied;
      Object.assign(b.style, { left: `${left}px`, top: `${top}px`, right: 'auto', bottom: 'auto',
        width: `${c.size}px`, height: `${c.size}px`, transformOrigin: 'top left', transform: xform, placeItems: 'center' });
    } else {
      const right = Math.round(c.right * scale);
      const bottom = Math.round(c.bottom * scale);
      const applied = `c:${right}:${bottom}:${c.size}:${scale}`;
      if (applied === this.lastSeatApplied) return;
      this.lastSeatApplied = applied;
      Object.assign(b.style, { right: `${right}px`, bottom: `${bottom}px`, left: 'auto', top: 'auto',
        width: `${c.size}px`, height: `${c.size}px`, transformOrigin: 'bottom right', transform: xform, placeItems: 'center' });
    }
  }
}
