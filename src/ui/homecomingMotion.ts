import type { Rekindled, StockTurn } from '../engine/homecoming';
import { abilityArtworkImage, abilityArtworkUrl } from '../render/abilityArtwork';
import { paintReturn, paintStock, returnMs, stockMs } from '../render/vis/homecomingArt';
import { PanelMotion } from './panelMotion';

export class HomecomingMotion extends PanelMotion {
  rekindle(cue: Rekindled, panel: HTMLElement, contact: DOMRect, valid: () => boolean): void {
    abilityArtworkImage(abilityArtworkUrl('skill',cue.skill));
    this.play('homecomingMotion',panel,contact,valid,returnMs,
      (c,ms,quiet)=>paintReturn(c,cue,ms,quiet));
  }

  restock(cue: StockTurn, panel: HTMLElement, label: HTMLElement, valid: () => boolean): void {
    this.play('homecomingMotion',panel,label.getBoundingClientRect(),valid,stockMs,
      (c,ms,quiet)=>paintStock(c,cue,ms,quiet),0,
      ()=>panel.querySelector<HTMLElement>('[data-vheadline="'+cue.key+'"]'));
  }
}
