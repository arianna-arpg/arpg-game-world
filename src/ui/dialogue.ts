import { DIALOGUE_CFG } from '../data/dialogue';
import { MONSTERS } from '../data/monsters';
import { DialogueSession, DialogueVisits, type DialogueOffer } from '../engine/dialogue';
import type { DialogueActions } from '../engine/dialogueActions';
import type { NpcSpeechLine, World } from '../engine/world';
import { isTypingTarget } from '../core/input';
import type { Settings } from '../meta/settings';
import { PAD_CFG, padDisplay } from '../core/gamepad';
import { liveActorPortrait } from '../render/actorPortrait';
import { drawPortraitInto } from '../render/vis/portrait';
import { resolveSpeech, revealedChars } from '../render/vis/speech';
import { VIS_CFG } from '../render/vis/visConfig';
import { UI_SCALE_CFG, uiScaleNow } from './uiScale';
import { seatDialogue } from './dialogueLayout';
import { panelMoved } from './panelmove';
import { Z_LADDER } from './zorder';
import { FOLIO_SHELVED_CLASS } from './folio';
import { panelCloseHtml } from './panelClose';

export interface DialogueWorkspace {
  readonly active: boolean;
  readonly choosing: boolean;
  repeatable?(world: World, speakerId: number): boolean;
  sync(world: World, speakerId: number): void;
  reset(): void;
  back(): void;
}

/** Provenance accompanies commands so future outcomes can attribute the answer. */
export interface DialogueActionContext {
  world: World;
  ownerId: string;
  speakerId: number;
  offerKey: string;
  nodeId?: string;
  choiceId: string;
}

interface DialogueHost {
  settings: () => Settings;
  padActive: () => boolean;
  hudTop: () => number | undefined;
  resolveText: (text: string) => string;
  actions: DialogueActions<DialogueActionContext>;
  available: () => boolean;
  createWorkspace?: (root: HTMLElement, changed: () => void) => DialogueWorkspace;
}

/** A non-modal reader. Movement stays live; leaving focus ends the exchange.
 * Text and portrait use the existing speech/portrait fabrics. No NPC ids,
 * rewards or quest logic belong in this surface. */
export class DialogueUI {
  readonly root: HTMLElement;
  readonly session = new DialogueSession();
  private readonly visits = new DialogueVisits();
  private readonly portrait: HTMLCanvasElement;
  private readonly title: HTMLElement;
  private readonly ink: HTMLElement;
  private readonly rest: HTMLElement;
  private readonly inkText: Text;
  private readonly restText: Text;
  private readonly accessible: HTMLElement;
  private readonly next: HTMLButtonElement;
  private readonly finishButton: HTMLButtonElement;
  private readonly back: HTMLButtonElement;
  private readonly progress: HTMLElement;
  private readonly choices: HTMLElement;
  private readonly status: HTMLElement;
  private choiceSignature = '';
  private world: World | null = null;
  private scene = -1;
  private available = false;
  private pageKey = '';
  private elapsed = 0;
  private lastTime = 0;
  private revealed = false;
  private fullPage = '';
  private lastTitle = '';
  private lastSpeakerAttr = '';
  private lastSpeakerInk = '';
  private lastRevealedCount = -1;
  private lastChoosingAttr = '';
  private lastActivityAttr = '';
  private lastNextText = '';
  private lastProgressText = '';
  private lastPortraitSpeakerId = -1;
  private lastPortraitAt = -Infinity;
  private lastHudTop = NaN;
  private lastLayoutW = -1;
  private lastLayoutH = -1;
  private lastLayoutScale = NaN;
  private lastLayoutMoved = false;
  private readonly reducedMotionQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  private heldKeys = new Set<string>();
  private readonly workspace?: DialogueWorkspace;
  private workspaceIdle = true;

  constructor(private host: DialogueHost) {
    const style = document.createElement('style');
    style.textContent = `
      .npc-dialogue { position:fixed; box-sizing:border-box; transform:none;
        display:flex; flex-direction:column;
        z-index:${Z_LADDER.serviceWorkspace}; color:#eee0c4; padding:12px 18px 10px;
        border:1px solid #b29762; border-radius:5px; background:linear-gradient(120deg,#28251ff7,#17191ffb);
        box-shadow:0 12px 48px #000b,inset 0 0 0 4px #111319,inset 0 0 0 5px #74634466;
        font-family:Verdana,sans-serif; cursor:var(--cursor-point,pointer); }
      .npc-dialogue[hidden] { display:none; }
      .npc-dialogue::before { content:''; position:absolute; inset:9px; border:1px solid #b297622a; pointer-events:none; }
      .dialogue-layout { display:grid; grid-template-columns:minmax(0,1fr) ${DIALOGUE_CFG.portraitSize}px; gap:16px; flex:1; min-height:0; overflow-y:auto;
        scrollbar-width:thin; scrollbar-color:#746344 #17191f; }
      .dialogue-name { position:relative; margin:0 32px 5px 0; color:var(--speaker-ink,#d8b87a);
        font:600 15px/1.4 Verdana,sans-serif; letter-spacing:.3px; flex-shrink:0; }
      .dialogue-page { margin:0; min-height:0; font:${DIALOGUE_CFG.fontSize}px/${DIALOGUE_CFG.lineHeight} Georgia,serif;
        overflow-wrap:anywhere; white-space:pre-wrap; cursor:var(--cursor-point,pointer); }
      .dialogue-unread { visibility:hidden; }
      .dialogue-portrait { align-self:start; border:1px solid #a58a535e; padding:5px; border-radius:3px;
        background:radial-gradient(ellipse at 50% 55%,#60513255,#11151ccc 73%); box-shadow:inset 0 0 0 3px #14151a; }
      .dialogue-portrait canvas { display:block; width:100%; height:auto; }
      .npc-dialogue[data-choosing=true] .dialogue-portrait { align-self:start; position:sticky; top:0; }
      .dialogue-footer { display:flex; gap:16px; align-items:center; margin-top:6px; min-height:28px; flex-shrink:0; }
      .dialogue-progress { color:#b5a68a; font:11px Verdana,sans-serif; flex:1; }
      .npc-dialogue button:not(.panel-x):not(.panel-lock) { font:12px Verdana,sans-serif; color:#eee0c4; cursor:var(--cursor-point,pointer);
        background:#74603b33; border:1px solid #9d845377; border-radius:3px; padding:7px 12px; }
      .npc-dialogue button:not(.panel-x):not(.panel-lock):hover,.npc-dialogue button:focus-visible { background:#a58a5350; border-color:#d6bc7b; outline:1px solid #d6bc7b; }
      .dialogue-accessible { position:absolute; width:1px; height:1px; padding:0; overflow:hidden; clip-path:inset(50%); }
      .dialogue-choices { display:flex; flex-direction:column; gap:6px; margin-top:8px; }
      .dialogue-choices[hidden], .dialogue-footer button[hidden] { display:none; }
      .dialogue-choices button { text-align:left; white-space:normal; overflow-wrap:anywhere; }
      .dialogue-choices button:disabled { opacity:.6; cursor:default; }
      .dialogue-status { color:#e0be8a; font:11px/1.4 Verdana,sans-serif; }
      .dialogue-status:empty { display:none; }
      .npc-dialogue[data-activity=true] .dialogue-page { display:none; }
      .npc-dialogue[data-compact=true] .dialogue-layout { grid-template-columns:minmax(0,1fr) 80px; gap:12px; }
      .npc-dialogue[data-compact=true] .dialogue-page { font-size:16px; }
      /* In a shallow seat, share one row for the speaker and navigation so the topics can still scroll. */
      .npc-dialogue[data-shallow=true]:not([hidden]) { display:grid; grid-template-columns:minmax(0,1fr) auto;
        grid-template-rows:auto minmax(0,1fr); gap:3px 6px; padding:5px 9px; }
      .npc-dialogue[data-shallow=true] > .panel-x-row { grid-area:1/1/2/-1; align-self:start; }
      .npc-dialogue[data-shallow=true] .dialogue-name { grid-area:1/1; align-self:center; margin:0; padding:0;
        overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
      .npc-dialogue[data-shallow=true] .dialogue-footer { grid-area:1/2; gap:4px; margin:0 56px 0 0; }
      .npc-dialogue[data-shallow=true] .dialogue-layout { grid-area:2/1/3/-1; }
    `;
    document.head.appendChild(style);
    this.root = document.createElement('section');
    this.root.id = 'npc-dialogue';
    this.root.className = `panel npc-dialogue ${UI_SCALE_CFG.markerClass}`;
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'false');
    this.root.setAttribute('aria-labelledby', 'npc-dialogue-title');
    this.root.innerHTML = `${panelCloseHtml()}
      <h2 class="dialogue-name" id="npc-dialogue-title"></h2><div class="dialogue-layout"><div>
      <p class="dialogue-page" aria-hidden="true"><span class="dialogue-ink"></span><span class="dialogue-unread"></span></p>
      <div class="dialogue-accessible" aria-live="polite" aria-atomic="true"></div>
      <div class="dialogue-choices" role="group" aria-label="Responses" hidden></div>
      <div class="dialogue-status" role="status"></div><div class="conversation-workspace"></div></div>
      <div class="dialogue-portrait"><canvas aria-hidden="true"></canvas></div></div>
      <div class="dialogue-footer"><span class="dialogue-progress"></span>
      <button class="dialogue-back" type="button" hidden>Back to topics</button>
      <button class="dialogue-finish" type="button">Finish</button>
      <button class="dialogue-next" type="button"></button></div>`;
    document.body.appendChild(this.root);
    const get = <T extends Element>(selector: string): T => this.root.querySelector<T>(selector)!;
    this.portrait = get('canvas'); this.title = get('.dialogue-name');
    this.ink = get('.dialogue-ink'); this.rest = get('.dialogue-unread');
    this.inkText = document.createTextNode('');
    this.restText = document.createTextNode('');
    this.ink.appendChild(this.inkText);
    this.rest.appendChild(this.restText);
    this.accessible = get('.dialogue-accessible'); this.next = get('.dialogue-next');
    this.finishButton = get('.dialogue-finish'); this.back = get('.dialogue-back');
    this.progress = get('.dialogue-progress');
    this.choices = get('.dialogue-choices'); this.status = get('.dialogue-status');
    this.workspace = host.createWorkspace?.(get('.conversation-workspace'), () => this.renderControls());
    this.next.onclick = () => this.advance();
    this.finishButton.onclick = () => this.close();
    this.back.onclick = () => { this.workspace?.back(); this.renderControls(); };
    get<HTMLButtonElement>('[data-panel-x]').onclick = event => {
      event.preventDefault(); event.stopPropagation(); this.close();
    };
    // One surface gesture, including portrait, heading and margins. Nested
    // controls own their click; it must never also advance the conversation.
    this.root.addEventListener('click', event => {
      if (event.button !== 0 || !(event.target instanceof Element)
        || event.target.closest('button,a,input,select,textarea,[role="button"],.dialogue-choices')) return;
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && this.root.contains(selection.anchorNode)) return;
      this.advance();
    });
    this.root.addEventListener('pointerdown', event => event.stopPropagation());
    // Capture the bound advance before gameplay sees it. Autorepeat stays
    // consumed through keyup even if the final press closed the dialogue.
    window.addEventListener('keydown', event => {
      const code = event.code || event.key;
      if (isTypingTarget(event.target)) return;
      if (this.choosing && ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)
        && (!(event.target instanceof Element) || this.root.contains(event.target)
          || !event.target.closest('button,a,select,[role="button"]'))) {
        const buttons = [...this.root.querySelectorAll<HTMLButtonElement>('.dialogue-choices button:not(:disabled),.conversation-workspace button:not(:disabled)')]
          .filter(button => button.getClientRects().length > 0);
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1
          : at < 0 ? (event.key === 'ArrowUp' ? buttons.length - 1 : 0)
          : (at + (event.key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length;
        event.preventDefault(); event.stopImmediatePropagation(); this.heldKeys.add(code);
        buttons[index]?.focus(); return;
      }
      const control = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('button') : null;
      if (!this.heldKeys.has(code) && this.open && control && this.root.contains(control)
        && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault(); event.stopImmediatePropagation();
        if (!event.repeat) { this.heldKeys.add(code); control.click(); }
        return;
      }
      // Focused controls own native activation, including explicit response
      // choices. The advance button alone shares the bound advance gesture.
      if (!this.heldKeys.has(code) && event.target instanceof Element
        && event.target.closest('button,a,select,[role="button"]')
        && !event.target.closest('.dialogue-next')) return;
      if (!this.heldKeys.has(code) && (!this.open || (event.key !== 'Enter' && event.key !== ' '))) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (!event.repeat && !this.heldKeys.has(code)) {
        this.heldKeys.add(code);
        this.advance();
      }
    }, true);
    window.addEventListener('keyup', event => this.heldKeys.delete(event.code || event.key), true);
    window.addEventListener('blur', () => this.heldKeys.clear());
    window.addEventListener('resize', () => this.syncLayout());
  }

  get open(): boolean { return !this.root.hidden && !this.root.classList.contains(FOLIO_SHELVED_CLASS); }
  get choosing(): boolean { return this.open && (this.revealed && this.session.awaitingChoice || !!this.workspace?.choosing); }

  /** Nearby conversations follow reach; distant invitations follow their
   * authored lifetime. Neither read widens the range of NPC actions. */
  get engaged(): boolean {
    const speaker = this.session.reading?.offer.speakerId;
    return speaker !== undefined && !!this.world
      && (this.world.npcDialogues.activeCallout()?.a.id === speaker || this.world.npcDialogueReachable(speaker));
  }

  /** Seat before DOM hit-testing as well as after rendering a new page. */
  syncLayout(): void {
    if (this.root.hidden) return;
    const hudTop = this.host.hudTop();
    const normHudTop = hudTop ?? -1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = uiScaleNow();
    const moved = panelMoved(this.root);
    if (
      normHudTop === this.lastHudTop &&
      vw === this.lastLayoutW &&
      vh === this.lastLayoutH &&
      scale === this.lastLayoutScale &&
      moved === this.lastLayoutMoved
    ) {
      return;
    }
    this.lastHudTop = normHudTop;
    this.lastLayoutW = vw;
    this.lastLayoutH = vh;
    this.lastLayoutScale = scale;
    this.lastLayoutMoved = moved;
    seatDialogue(this.root, hudTop);
  }

  setAvailable(available: boolean): void {
    this.available = available;
    const hide = !available || !this.session.reading;
    if (this.root.hidden !== hide) {
      this.root.hidden = hide;
      if (!hide) {
        this.lastHudTop = NaN;
        this.lastPortraitAt = -Infinity;
      }
    }
  }

  private finish(offer: DialogueOffer | null): void {
    if (offer) this.world?.finishNpcDialogue(offer.speakerId);
  }

  reset(): void {
    this.visits.reset();
    this.session.reset(); this.world = null; this.scene = -1; this.pageKey = '';
    if (!this.root.hidden) this.root.hidden = true;
    this.lastTitle = '';
    this.lastSpeakerAttr = '';
    this.lastSpeakerInk = '';
    this.lastRevealedCount = -1;
    this.lastChoosingAttr = '';
    this.lastActivityAttr = '';
    this.lastNextText = '';
    this.lastProgressText = '';
    this.lastPortraitSpeakerId = -1;
    this.lastPortraitAt = -Infinity;
    this.lastHudTop = NaN;
    this.choiceSignature = ''; this.choices.replaceChildren(); this.status.textContent = '';
    this.inkText.data = '';
    this.restText.data = '';
    this.workspace?.reset();
    this.workspaceIdle = true;
  }

  sync(world: World, line: NpcSpeechLine | null, focusId: number | null, skipLayoutIfClean = false): void {
    if (world !== this.world || this.scene !== world.dialogueScene) {
      this.reset(); this.world = world; this.scene = world.dialogueScene; this.lastTime = world.time;
    }
    const offer = this.available && line
      ? world.npcDialogues.readerOffer(line.a, line.text, DIALOGUE_CFG.pageChars, this.host.resolveText) : null;
    let cooling = false;
    if (focusId !== null && this.visits.has(focusId)) {
      const repeatable = this.workspace?.repeatable?.(world, focusId) || !!offer?.choices?.length;
      const cooldown = repeatable ? 0 : world.npcDialogueRepeatCooldown(focusId);
      if (this.available && this.visits.rearm(focusId, world.localSeat.lastMovedAt, cooldown)) {
        // Retire any remaining conversation tab after a service was closed.
        // Do not admit this frame's old ready line; the next frame starts a
        // fresh dwell through the world's single attention clock.
        this.finish(this.session.close()); this.session.reset(); this.workspace?.reset();
        this.pageKey = ''; this.lastRevealedCount = -1; this.root.hidden = true;
        world.restartNpcDialogueDwell(focusId);
        return;
      }
      cooling = this.visits.cooling(focusId, world.time, cooldown);
    }
    const wasReading = this.session.reading;
    this.finish(this.session.sync(focusId, cooling ? null : offer));
    // An approach made during cooldown is spent too. Expiry while standing
    // there must not turn that old approach into a delayed conversation.
    if (cooling && !this.session.reading) this.session.dismiss();
    if (this.session.reading && wasReading?.offer.speakerId !== this.session.reading.offer.speakerId)
      this.visits.opened(this.session.reading.offer.speakerId);
    const dt = Math.max(0, Math.min(0.1, world.time - this.lastTime));
    this.lastTime = world.time;
    this.setAvailable(this.available);
    if (!this.session.reading) {
      if (!this.workspaceIdle) {
        this.workspace?.reset();
        this.workspaceIdle = true;
      }
      return;
    }
    this.workspaceIdle = false;
    if (!this.available) return;
    const reading = this.session.reading!;
    const actor = world.actors.find(a => a.id === reading.offer.speakerId && !a.dead);
    if (!actor) { this.close(); return; }
    const key = String(this.session.revision);
    if (this.pageKey !== key) {
      this.pageKey = key; this.elapsed = 0; this.revealed = false;
      this.lastRevealedCount = -1;
      this.fullPage = this.session.node!.pages[reading.page];
      this.accessible.textContent = this.fullPage;
      this.status.textContent = '';
    } else this.elapsed += dt;
    if (this.lastTitle !== actor.name) {
      this.lastTitle = actor.name;
      this.title.textContent = actor.name;
    }
    this.workspace?.sync(world, actor.id);
    const speakerAttr = String(actor.id);
    if (this.lastSpeakerAttr !== speakerAttr) {
      this.lastSpeakerAttr = speakerAttr;
      this.root.dataset.speakerId = speakerAttr;
    }
    if (line && this.lastSpeakerInk !== line.color) {
      this.lastSpeakerInk = line.color;
      this.root.style.setProperty('--speaker-ink', line.color);
    }
    const tune = resolveSpeech(VIS_CFG.speech, actor.defId ? MONSTERS[actor.defId]?.speech : undefined);
    const count = this.revealed || !this.host.settings().speechTyping || tune.typingOff
      ? this.fullPage.length : revealedChars(this.fullPage, this.elapsed, tune.typing);
    this.revealed = count >= this.fullPage.length;
    if (count !== this.lastRevealedCount) {
      this.lastRevealedCount = count;
      this.inkText.data = this.fullPage.slice(0, count);
      this.restText.data = this.fullPage.slice(count);
    }
    this.renderControls();
    if (!skipLayoutIfClean) this.syncLayout();
    const px = Math.round(DIALOGUE_CFG.portraitSize * VIS_CFG.portrait.oversample);
    const resized = this.portrait.width !== px;
    if (resized) this.portrait.width = this.portrait.height = px;
    const needInitialPaint = resized || this.lastPortraitSpeakerId !== actor.id || this.lastPortraitAt === -Infinity;
    const reduced = this.reducedMotionQuery?.matches ?? false;
    if (needInitialPaint || (!reduced && (world.time < this.lastPortraitAt || world.time - this.lastPortraitAt >= 1 / 30))) {
      this.lastPortraitSpeakerId = actor.id;
      this.lastPortraitAt = world.time;
      drawPortraitInto(this.portrait, liveActorPortrait(actor), world.time);
    }
  }

  advance(): void {
    if (!this.open || !this.pageKey) return;
    if (this.workspace?.active) { this.close(); return; }
    if (!this.revealed) {
      this.revealed = true; this.lastRevealedCount = this.fullPage.length;
      this.inkText.data = this.fullPage; this.restText.data = ''; this.renderControls();
    } else if (!this.session.awaitingChoice) {
      if (!this.session.hasNext()) { this.close(); return; }
      this.finish(this.session.advance()); this.pageKey = ''; this.lastRevealedCount = -1; this.setAvailable(this.available);
    }
  }

  private renderControls(): void {
    const reading = this.session.reading, node = this.session.node;
    if (!reading || !node || !this.world) return;
    const bind = this.host.padActive() ? padDisplay(PAD_CFG.pointer.confirm) : 'ENTER';
    const choosing = this.revealed && this.session.awaitingChoice;
    const activity = !!this.workspace?.active;
    const finishing = activity || this.revealed && !choosing && !this.session.hasNext();
    const choosingAttr = String(choosing);
    if (this.lastChoosingAttr !== choosingAttr) {
      this.lastChoosingAttr = choosingAttr;
      this.root.dataset.choosing = choosingAttr;
    }
    const activityAttr = String(activity);
    if (this.lastActivityAttr !== activityAttr) {
      this.lastActivityAttr = activityAttr;
      this.root.dataset.activity = activityAttr;
    }
    const hideBack = !activity;
    if (this.back.hidden !== hideBack) this.back.hidden = hideBack;
    const hideNext = choosing && !activity;
    if (this.next.hidden !== hideNext) this.next.hidden = hideNext;
    const nextText = `${finishing ? 'Finish' : this.revealed ? 'Continue' : 'Reveal'}  ›${bind ? `  ${bind}` : ''}`;
    if (this.lastNextText !== nextText) {
      this.lastNextText = nextText;
      this.next.textContent = nextText;
    }
    // There is always an explicit Finish, even while revealing text, paging,
    // or awaiting an authored response. At rest it owns the advance binding.
    if (this.finishButton.hidden !== finishing) this.finishButton.hidden = finishing;
    const progressText = activity ? '' : choosing ? 'Choose a response' : node.pages.length > 1 ? `${reading.page + 1} / ${node.pages.length}` : '';
    if (this.lastProgressText !== progressText) {
      this.lastProgressText = progressText;
      this.progress.textContent = progressText;
    }
    const hideChoices = !choosing || activity;
    if (this.choices.hidden !== hideChoices) this.choices.hidden = hideChoices;
    const revision = this.session.revision;
    if (!choosing) {
      const signature = `${revision}|`;
      if (signature === this.choiceSignature) return;
      this.choiceSignature = signature;
      this.choices.replaceChildren();
      return;
    }
    const choiceList = node.choices ?? [];
    const rows = choiceList.map(choice => ({ choice,
      reason: this.session.choiceRefusal(choice.id) ?? (choice.action ? this.host.actions.refusal(this.actionContext(choice.id), choice.action) : null),
    }));
    const signature = `${revision}|` + rows.map(r => `${r.choice.id}:${r.choice.label}:${r.reason ?? ''}`).join('\x1f');
    if (signature === this.choiceSignature) return;
    this.choiceSignature = signature;
    const focused = this.choices.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset.dialogueChoice : undefined;
    this.choices.replaceChildren();
    for (const { choice, reason } of rows) {
      const button = document.createElement('button'); button.type = 'button';
      button.dataset.dialogueChoice = choice.id;
      button.textContent = choice.label + (reason ? ` — ${reason}` : '');
      button.disabled = reason !== null;
      button.addEventListener('click', () => this.choose(choice.id, revision));
      this.choices.appendChild(button);
      if (focused === choice.id && !button.disabled) button.focus({ preventScroll: true });
    }
  }

  private actionContext(choiceId: string): DialogueActionContext {
    const reading = this.session.reading!;
    return { world: this.world!, ownerId: this.world!.localSeat.id,
      speakerId: reading.offer.speakerId, offerKey: reading.offer.key, nodeId: reading.node, choiceId };
  }

  private choose(id: string, revision: number): void {
    const world = this.world, reading = this.session.reading;
    if (!this.open || !this.revealed || !world || !reading || !this.host.available()
      || this.scene !== world.dialogueScene || world.player.dead || world.player.downed
      || !world.actors.some(actor => actor.id === reading.offer.speakerId && !actor.dead)) return;
    const context = this.actionContext(id);
    const result = this.session.choose(id, revision, action => this.host.actions.run(context, action));
    if (!result) {
      this.status.textContent = 'That response is no longer available.';
      this.renderControls(); return;
    }
    this.finish(result.ended); this.pageKey = ''; this.lastRevealedCount = -1; this.setAvailable(this.host.available());
    // Retire old response buttons immediately, including two clicks in one frame.
    this.choices.replaceChildren(); this.choiceSignature = '';
  }

  /** Service X/Finish shares the conversation's re-entry latch, even while
   * its retained conversation tab remains available behind the service. */
  armReentry(): void {
    const speaker = this.session.reading?.offer.speakerId;
    if (speaker !== undefined && this.world) this.visits.dismiss(speaker, this.world.time, this.world.localSeat.lastMovedAt);
  }

  close(): boolean {
    if (!this.session.reading) return false;
    this.armReentry();
    this.finish(this.session.dismiss()); this.pageKey = ''; this.lastRevealedCount = -1; this.root.hidden = true;
    this.lastPortraitSpeakerId = -1; this.lastPortraitAt = -Infinity; this.lastHudTop = NaN;
    this.workspace?.reset();
    return true;
  }
}
