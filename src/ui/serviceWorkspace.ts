import { DIALOGUE_CFG } from '../data/dialogue';
import { panelSeatOf, PANEL_MOVE_CFG } from './panelmove';
import { uiScaleNow } from './uiScale';
import { Z_LADDER } from './zorder';

export const SERVICE_WORKSPACE_CFG = { edge: 16, gap: 14, width: 540, minHeight: 80 };
interface WorkspaceHost {
  services(): HTMLElement[];
  hudTop(): number | undefined;
}

/** NPC placement only. Inventory and its pages keep their own geometry and
 * selection. Small screens may overlap; overlap never changes membership. */
export class ServiceWorkspace {
  private managed = new Set<HTMLElement>();
  private appliedStamps = new WeakMap<HTMLElement, string>();

  constructor(private host: WorkspaceHost) {
    const style = document.createElement('style');
    style.textContent = `
      .panel.service-workspace:not([${PANEL_MOVE_CFG.movedAttr}]):not(.couch-left):not(.couch-right) {
        left:var(--service-left) !important; top:var(--service-top) !important;
        right:auto !important; bottom:auto !important; transform:none !important;
        width:var(--service-width) !important; max-width:var(--service-width) !important;
      }
      .panel.service-workspace { max-height:var(--service-height) !important;
        overflow-y:auto; scrollbar-gutter:stable; z-index:${Z_LADDER.serviceWorkspace}; }
      html[data-workspace-front="player"] .panel.service-workspace,
      html[data-workspace-front="player"] .npc-dialogue {
        z-index:${Z_LADDER.npcWorkspaceBack}; }
    `;
    document.head.appendChild(style);
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('resize', () => this.sync());
    }
  }

  sync(): void {
    // Conversation has its own bottom berth. Sharing NPC tabs must not force
    // it into the shop's top-left geometry (or change player geometry).
    const raw = this.host.services();
    let offered: HTMLElement[] | null = null;
    for (let i = 0; i < raw.length; i++) {
      const el = raw[i];
      if (!el.classList.contains('npc-dialogue')) (offered ??= []).push(el);
    }
    if (!offered && this.managed.size === 0) return;
    const list = offered ?? [];
    const active = new Set(list);
    for (const el of this.managed) if (!active.has(el)) {
      el.classList.remove('service-workspace');
      for (const key of ['left', 'top', 'width', 'height']) el.style.removeProperty(`--service-${key}`);
      this.appliedStamps.delete(el);
    }
    this.managed = active;
    if (list.length === 0) return;
    const scale = uiScaleNow(), c = SERVICE_WORKSPACE_CFG;
    const edge = c.edge * scale, top = DIALOGUE_CFG.workspaceTop * scale;
    const bottom = Math.min(window.innerHeight - edge, this.host.hudTop() ?? window.innerHeight - edge);
    const widthPx = `${Math.min(c.width, (window.innerWidth - edge * 2) / scale)}px`;
    const leftPx = `${c.edge}px`;
    const topPx = `${DIALOGUE_CFG.workspaceTop}px`;
    for (const el of list) {
      const heightPx = `${Math.max(c.minHeight, (bottom - (panelSeatOf(el)?.top ?? top) - c.gap) / scale)}px`;
      const stamp = `${leftPx}|${topPx}|${widthPx}|${heightPx}`;
      if (this.appliedStamps.get(el) === stamp && el.classList.contains('service-workspace')) continue;
      this.appliedStamps.set(el, stamp);
      el.classList.add('service-workspace');
      el.style.setProperty('--service-left', leftPx);
      el.style.setProperty('--service-top', topPx);
      el.style.setProperty('--service-width', widthPx);
      el.style.setProperty('--service-height', heightPx);
    }
  }
}
