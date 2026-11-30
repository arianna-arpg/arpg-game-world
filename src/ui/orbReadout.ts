import type { Actor } from '../engine/actor';
import type { World } from '../engine/world';
import { SURVIVAL_RESOURCES, visibleSurvivalMeter } from '../world/regions';

import { VITAL_MATERIALS, type GuardDial, type HudOrb, type VitalMaterial } from '../render/vis/vitalMaterials';
export type OrbReadoutKey = HudOrb | GuardDial;
export type { GuardDial, HudOrb } from '../render/vis/vitalMaterials';

const SURVIVAL_RESOURCE_LIST = Object.values(SURVIVAL_RESOURCES);

interface OrbFrameContext {
  maxLife: number;
  baseLifeRegen: number;
}

interface OrbStat {
  label: string;
  value: (actor: Actor, world: World, ctx: OrbFrameContext) => number | undefined;
  max?: (actor: Actor, ctx: OrbFrameContext) => number;
  color?: string;
  material?: VitalMaterial;
  state?: (actor: Actor, ctx: OrbFrameContext) => string;
  rate?: boolean;
}

const LIFE_ROWS: OrbStat[] = [
  { label: VITAL_MATERIALS.life.label, value: a => a.life, max: (_a, ctx) => ctx.maxLife, material: 'life',
    state: (a, ctx) => {
      const bm = a.sheet.get('bastionMitigation');
      return bm > 0 && a.life <= ctx.maxLife * a.lowLifeLine()
        ? `Bastion −${Math.round(Math.min(0.6, bm) * 100)}%` : '';
    } },
  { label: 'Reserved life', value: a => a.reservedLife || undefined },
  { label: 'Life ceiling', value: a => a.reservedLife || a.lifeSealAt !== undefined
    ? Math.min(a.lifeCeiling(), a.lifeSealAt ?? Infinity) : undefined },
  { label: VITAL_MATERIALS.es.label, value: a => a.es, max: a => a.maxEs(), material: 'es',
    state: a => a.esRecharging ? 'Recharging' : '' },
  { label: VITAL_MATERIALS.poise.label, value: a => a.poise, max: a => a.maxPoise(), material: 'poise',
    state: a => a.poiseBroken ? 'Broken' : a.poise > a.maxPoise() ? 'Overcharged' : '' },
  { label: VITAL_MATERIALS.insight.label, value: a => a.insight, max: a => a.maxInsight(), material: 'insight' },
  { label: VITAL_MATERIALS.endurance.label, value: a => a.endurance, max: a => a.maxEndurance(), material: 'endurance' },
  { label: VITAL_MATERIALS.ward.label, material: 'ward',
    value: a => a.ward > 0 ? a.ward : (a.sheet.get('wardThreshold') > 0 ? 0 : undefined),
    state: a => {
      const t = Math.round(a.sheet.get('wardThreshold'));
      if (t <= 0) return '';
      return a.ward <= t + 0.5 ? `Equilibrium ${t}` : `Floor ${t}`;
    } },
  { label: 'Ward regen', material: 'ward', rate: true, value: (a, _w, ctx) => {
      const raw = a.sheet.get('wardPerSec')
        + Math.max(0, ctx.maxLife - a.life) * a.sheet.get('missingLifeToWardRate')
        + ctx.baseLifeRegen * a.sheet.get('lifeRegenToWard');
      const net = raw * a.sheet.get('wardGain');
      return net >= 0.1 ? net : undefined;
    } },
  { label: VITAL_MATERIALS.absorb.label, material: 'absorb', value: a => a.absorbTotal || undefined },
  { label: 'Base regen', value: (_a, _w, ctx) => ctx.baseLifeRegen || undefined, rate: true },
];

const MANA_ROWS: OrbStat[] = [
  { label: VITAL_MATERIALS.mana.label, value: a => a.mana, max: a => a.maxMana(), material: 'mana' },
  { label: 'Reserved mana', value: a => a.reservedMana || undefined },
  { label: 'Usable maximum', value: a => a.reservedMana ? a.availableMaxMana() : undefined },
  { label: 'Base regen', value: a => a.basePoolRegen('mana') || undefined, rate: true },
];

const ZERO_LIFE_CTX: OrbFrameContext = { maxLife: 0, baseLifeRegen: 0 };

/** Each number keeps its DOM node and each meter its track throughout the hover. */
export class OrbReadout {
  private readonly key: OrbReadoutKey;
  private readonly needsLifeCtx: boolean;
  private readonly rows;
  private lastActor: Actor | null = null;
  private lastRev = -1;
  private lastLife = NaN;
  private lastResLife = NaN;
  private lastSeal = NaN;
  private lastEs = NaN;
  private lastEsRech = false;
  private lastMana = NaN;
  private lastResMana = NaN;
  private lastWard = NaN;
  private lastAbsorb = NaN;
  private lastPoise = NaN;
  private lastPoiseBroken = false;
  private lastInsight = NaN;
  private lastEndurance = NaN;
  private lastEnduranceOver = false;
  private lastSurvStamp = '';

  constructor(card: HTMLElement, key: OrbReadoutKey) {
    this.key = key;
    this.needsLifeCtx = key === 'life';
    const list = document.createElement('dl');
    list.className = 'orb-readout';
    let stats: OrbStat[];
    if (key === 'mana') {
      const meters: OrbStat[] = SURVIVAL_RESOURCE_LIST.map(def => ({
        label: def.label, color: def.color, max: () => def.max,
        value: (actor: Actor, world: World) => visibleSurvivalMeter(world, actor, def),
      }));
      stats = [...MANA_ROWS, ...meters];
    } else {
      stats = key === 'life' ? LIFE_ROWS : LIFE_ROWS.filter(stat => stat.material === key);
    }
    this.rows = stats.map(stat => {
      const row = document.createElement('div');
      const label = document.createElement('dt');
      const value = document.createElement('dd');
      const reading = document.createTextNode('');
      value.append(reading);
      const material = stat.material && VITAL_MATERIALS[stat.material];
      if (material) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '-8 -8 16 16');
        svg.setAttribute('aria-hidden', 'true');
        const mark = document.createElementNS(svg.namespaceURI, 'path');
        mark.setAttribute('d', material.glyph);
        svg.append(mark);
        label.append(svg);
        row.style.setProperty('--orb-ink', material.ink);
      } else if (stat.color) row.style.setProperty('--orb-ink', stat.color);
      label.append(stat.label);
      row.append(label, value);
      const fill = stat.max ? document.createElement('i') : null;
      if (fill) {
        const track = document.createElement('span');
        track.className = 'orb-track';
        track.setAttribute('aria-hidden', 'true');
        track.append(fill);
        row.append(track);
      }
      list.append(row);
      return { stat, row, reading, fill, fraction: -1, lastDispVal: NaN, lastDispMax: NaN, lastState: '\0' };
    });
    card.replaceChildren(list);
  }

  update(actor: Actor, world: World): void {
    const rev = actor.sheet.revision;
    const seal = actor.lifeSealAt ?? -1;
    const endOver = Boolean((actor as { enduranceOvercharged?: boolean }).enduranceOvercharged);
    let survStamp = '';
    if (this.key === 'mana' && actor.survival) {
      for (let i = 0; i < SURVIVAL_RESOURCE_LIST.length; i++) {
        const v = visibleSurvivalMeter(world, actor, SURVIVAL_RESOURCE_LIST[i]);
        survStamp += (v === undefined ? '_' : v) + ',';
      }
    }
    if (
      this.lastActor === actor &&
      this.lastRev === rev &&
      this.lastLife === actor.life &&
      this.lastResLife === actor.reservedLife &&
      this.lastSeal === seal &&
      this.lastEs === actor.es &&
      this.lastEsRech === actor.esRecharging &&
      this.lastMana === actor.mana &&
      this.lastResMana === actor.reservedMana &&
      this.lastWard === actor.ward &&
      this.lastAbsorb === actor.absorbTotal &&
      this.lastPoise === actor.poise &&
      this.lastPoiseBroken === actor.poiseBroken &&
      this.lastInsight === actor.insight &&
      this.lastEndurance === actor.endurance &&
      this.lastEnduranceOver === endOver &&
      this.lastSurvStamp === survStamp
    ) {
      return;
    }
    this.lastActor = actor;
    this.lastRev = rev;
    this.lastLife = actor.life;
    this.lastResLife = actor.reservedLife;
    this.lastSeal = seal;
    this.lastEs = actor.es;
    this.lastEsRech = actor.esRecharging;
    this.lastMana = actor.mana;
    this.lastResMana = actor.reservedMana;
    this.lastWard = actor.ward;
    this.lastAbsorb = actor.absorbTotal;
    this.lastPoise = actor.poise;
    this.lastPoiseBroken = actor.poiseBroken;
    this.lastInsight = actor.insight;
    this.lastEndurance = actor.endurance;
    this.lastEnduranceOver = endOver;
    this.lastSurvStamp = survStamp;

    let ctx = ZERO_LIFE_CTX;
    if (this.needsLifeCtx) {
      const maxLife = actor.maxLife();
      ctx = { maxLife, baseLifeRegen: actor.basePoolRegen('life', maxLife) };
    }
    for (let i = 0; i < this.rows.length; i++) {
      const entry = this.rows[i];
      const { stat, row, reading, fill } = entry;
      const n = stat.value(actor, world, ctx);
      const max = stat.max?.(actor, ctx);
      const hide = n === undefined || (i !== 0 && max !== undefined && max <= 0);
      if (row.hidden !== hide) row.hidden = hide;
      if (n === undefined || hide) continue;
      const state = stat.state?.(actor, ctx) ?? '';
      const dispVal = stat.rate ? n : Math.max(0, Math.ceil(n));
      const dispMax = max === undefined ? -1 : Math.ceil(max);
      if (dispVal !== entry.lastDispVal || dispMax !== entry.lastDispMax || state !== entry.lastState) {
        entry.lastDispVal = dispVal;
        entry.lastDispMax = dispMax;
        entry.lastState = state;
        const current = stat.rate ? n.toFixed(1) + '/s' : String(dispVal);
        const text = (state ? state + ' · ' : '') + current + (max === undefined ? '' : ' / ' + dispMax);
        if (reading.data !== text) reading.data = text;
      }
      if (fill && max !== undefined) {
        const fraction = max > 0 ? Math.max(0, Math.min(1, n / max)) : 0;
        if (fraction !== entry.fraction) {
          fill.style.transform = `scaleX(${fraction})`;
          entry.fraction = fraction;
        }
      }
    }
  }
}
