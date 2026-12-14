import {skillAcquisition, supportRules, supportMatchesTags, compareEntries, matchesQuery} from './database-rules.js?v=hw22';
/* Hollow Wake · Database
   Loads the exported JSON (generated from src/data/) and renders a searchable,
   filterable catalog. No game facts are hard-coded here. */
(function () {
  'use strict';

  var DATA_DIR = '../data/';
  var PALETTE = { skill: '#ff8a4c', support: '#a98bff', unique: '#c98b3c', monster: '#ef6b6b', class: '#e9c46a' };
  var TYPE_LABEL = { all: 'All', skill: 'Arts', support: 'Inscriptions', unique: 'Uniques', monster: 'Monsters', class: 'Classes' };
  var KIND_LABEL = { skill: 'art', support: 'inscription', unique: 'unique', monster: 'monster', class: 'class' };
  // Monster portraits (assets/portraits.js: the game's own painters, bundled).
  // Sizes are CSS px; backing stores ride the bundle's oversample factor.
  var PORTRAIT = { card: 44, detail: 132 };
  function portraitsReady() { return typeof window.HWPortraits === 'object' && !!window.HWPortraits; }
  function portraitOS() { try { return window.HWPortraits.oversample() || 2; } catch (e) { return 2; } }

  var state = { type: 'all', q: '', sort: 'recommended', tags: new Set(), dmg: new Set(), faction: new Set(), acquisition: new Set(), drops: new Set() };
  var DB = { all: [], meta: null };

  var el = {
    tabs: document.getElementById('tabs'),
    filters: document.getElementById('filters'),
    grid: document.getElementById('grid'),
    empty: document.getElementById('empty'),
    rescount: document.getElementById('rescount'),
    q: document.getElementById('q'),
    sort: document.getElementById('sort'),
    banner: document.getElementById('banner'),
    genstamp: document.getElementById('genstamp'),
    scrim: document.getElementById('scrim'),
    drawer: document.getElementById('drawer'),
  };

  function fetchJSON(name) {
    return fetch(DATA_DIR + name + '.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); })
      .catch(function (e) { console.warn('[db] could not load', name, e.message); return null; });
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function cap(s) { var str = String(s == null ? '' : s); return str ? str.charAt(0).toUpperCase() + str.slice(1) : ''; }
  function humanWords(s) {
    return String(s == null ? '' : s)
      .replace(/[_-]+/g, ' ')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .trim()
      .toLowerCase();
  }
  var TAG_LABEL = {
    'cast:instant': 'instant-cast',
    'cast:timed': 'cast-time',
    'cast:channel': 'channeled',
    'cast:held': 'held',
  };
  function formatTag(t) {
    var s = String(t == null ? '' : t);
    if (TAG_LABEL[s]) return TAG_LABEL[s];
    if (s.indexOf('body:') === 0 || s.indexOf('minion:') === 0) {
      var slug = s.slice(s.indexOf(':') + 1);
      return slug === 'skeletal_mage' ? 'skeleton mage' : humanWords(slug);
    }
    if (s.indexOf('satellite:') === 0 || s.indexOf('aurora:') === 0 || s.indexOf('creeper:') === 0) {
      var parts = s.split(':');
      return humanWords(parts[1]) + ' ' + parts[0];
    }
    if (s.indexOf('vs:') === 0) return 'against ' + humanWords(s.slice(3)) + ' enemies';
    if (s.indexOf(':') !== -1) {
      var kv = s.split(':');
      return humanWords(kv[1]) + ' ' + humanWords(kv[0]);
    }
    return /[_]|[a-z][A-Z]/.test(s) ? humanWords(s) : s;
  }
  var DELIVERY_LABEL = {
    detonateProjectile: 'detonate projectile',
  };
  function formatDelivery(d) {
    if (!d) return d;
    return DELIVERY_LABEL[d] || (/[_]|[a-z][A-Z]/.test(d) ? humanWords(d) : d);
  }
  var MECHANISM_LABEL = {
    strikes: 'hit-dealing art',
    cooldown: 'art with a cooldown',
    periodicConstruct: 'periodically acting construct',
    awaitRelease: 'held-release art',
    affliction: 'damaging-ailment art',
    'affliction:bleed': 'bleed-applying art',
    'affliction:burn': 'burn-applying art',
    triggerable: 'triggerable active art',
    channelFinish: 'channeled art with a release finale',
    gatherable: 'power-gathering art',
    longCast: 'cast-time art',
    statusCurse: 'status-applying curse',
    guard: 'guard stance art',
    guardCastable: 'art usable while guarding',
    surface: 'ground-surface art',
    'surface:standing': 'lingering ground surface',
    'surface:directional': 'directional ground surface',
    brim: 'gauge-filling art',
    engagement: 'sustained aura, summon, or guard stance',
    'flight:mints': 'munition-generating projectile',
    'flight:spends': 'munition-spending projectile',
    'flight:children': 'splitting or sub-projectile art',
    'status:doom': 'Doom-applying art',
    'status:stacking': 'stacking-status art',
    'status:power': 'scalable-status art',
    landing: 'targeted-landing art',
    'barCast:overcharge': 'overcharge art',
    'barCast:timing': 'timed-release art',
    dome: 'protective dome art',
    'pour:surge': 'instant-recovery flask',
    'pour:settle': 'recovery-over-time flask',
    resourceCost: 'art with a Mana or Life cost',
    'minionLifecycle:respawn': 'respawning companion or minion',
    'minionLifecycle:decay': 'temporary minion',
    spawnedObject: 'object- or construct-placing art',
    turnLimited: 'turn-limited channel or dash',
    aimable: 'aimed art',
    castTime: 'art with a cast or attack time',
    fuse: 'delayed-detonation art',
    unleashable: 'seal-repeatable spell',
    meleeSwing: 'melee swing attack',
    'meleeSwing:arc': 'sweeping arc melee attack',
    totemable: 'totem-castable art',
    steerable: 'steerable projectile or beam',
    offeringBuff: 'corpse-offering art',
    bankless: 'art without innate charge banks',
    'bankless:munition': 'art without innate munition banks',
    embed: 'impaling or embedding projectile',
    displaces: 'knockback or displacement art',
    shove: 'shoving or knocking art',
    writ: 'Living Writ art',
    optic: 'Catoptric Optic art',
    beam: 'beam art',
    armature: 'Bone Armature art',
    armatureProjectable: 'projectable Armature art',
    tether: 'tethering art',
    telluricConstruct: 'Telluric Lodestar construct',
    caparisonSteed: 'Caparison steed or mount art',
    cultivar: 'Cultivar Alchemy art',
    leyden: 'Leyden Crucible art',
    leydenCatchHost: 'Leyden projectile-catching art',
    ultimateGauge: 'gauge-fueled Ultimate art',
    ultimateDuration: 'sustained-presence Ultimate art',
    'exclusive:trigger': 'one trigger inscription per art',
    'exclusive:fissurePath': 'one fissure-path inscription per art',
    'exclusive:curseField': 'one curse-field inscription per art',
    'exclusive:auraReserve': 'one reservation inscription per art',
    'exclusive:cadence': 'one cadence inscription per art',
    'exclusive:aoeShape': 'one area-shape inscription per art',
    'exclusive:aim': 'one aim-behavior inscription per art',
    'exclusive:trail': 'one wake-trail inscription per art',
    'exclusive:projReturn': 'one projectile-return inscription per art',
    'exclusive:ultimateGauge': 'one Ultimate-gauge inscription per art',
    movableWorkshop: 'autonomous casting construct',
    constructOrWrit: 'placed construct or Living Writ art',
    periodicWarrant: 'ticking Writ, ailment, or ground art',
    countersealable: 'ailment-, debuff-, or Writ-applying art',
    queuePlacement: 'placed construct or Living Writ art',
    departureSeal: 'placed construct, Living Writ, or curse art',
    verdictStrike: 'direct hit-dealing art',
    jumpEffect: 'chaining, spreading, or Writ art',
    'glasswork:fixture': 'stationary construct or Catoptric Optic art',
    'glasswork:cut': 'piercing projectile art',
    'glasswork:array': 'aimed stationary construct or Optic art',
    'glasswork:solar': 'projectile or beam art',
    'glasswork:bore': 'projectile, Optic, or stationary construct art',
    riggableCord: 'tether, Armature, or cord-linked art',
    riggedPlacement: 'single-body placed construct',
    puppetSubject: 'summon or placed construct',
    projectileFlight: 'projectile art',
    areaMorph: 'circular, square, or triangular area art',
    hostileImprint: 'debuff- or ailment-applying art',
    placedConstruct: 'placed construct art',
    'saddleHost:armour': 'steed or tamed companion art',
    'saddleHost:movement': 'steed or movement art',
    'saddleHost:strike': 'cast-time or channeled melee art',
    'saddleHost:horseshoes': 'movement or rideable mount art',
    'saddleHost:bond': 'tamed companion art',
    'saddleHost:gunner': 'projectile attack or rideable mount art',
    beadedRim: 'ring-, crescent-, or rim-shaped area art',
    tickingGround: 'lingering damage-over-time ground art',
    activeStrike: 'attack or spell art',
    stagedObject: 'staged construct, Writ, or overcharge art',
    stationaryObject: 'stationary construct art',
    timedObject: 'timed construct, summon, Writ, or lingering ground art',
    martialStrike: 'melee, cone, or sweeping strike art',
    'martialStrike:chain': 'unchained melee or cone strike art',
    'martialStrike:chi': 'melee, cone, sweep, or projectile art',
    chargeConsumer: 'charge-spending art',
  };
  function formatMechanism(name) {
    var s = String(name == null ? '' : name);
    if (MECHANISM_LABEL[s]) return MECHANISM_LABEL[s];
    if (s.indexOf('exclusive:') === 0) return 'one ' + humanWords(s.slice(10)) + ' inscription per art';
    if (s.indexOf(':') !== -1) {
      var kv = s.split(':');
      return humanWords(kv[1]) + ' ' + humanWords(kv[0]);
    }
    return humanWords(s);
  }
  function accent(e) {
    var c = e.color || (e.raw && e.raw.color);
    if (typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) return c;
    return PALETTE[e.type] || '#9fb2c9';
  }

  // ---- load ---------------------------------------------------------------
  // Normally reads the exported JSON via fetch. If the page ships an embedded
  // dataset (window.__HW_DATA, used by the self-contained preview build), use
  // that instead; no server required.
  function loadAll() {
    window.HWIcons?.prepare?.();
    if (window.__HW_DATA) {
      var d = window.__HW_DATA;
      return Promise.resolve([d.meta, d.skills, d.supports, d.monsters, d.classes, d.uniques]);
    }
    return Promise.all([
      fetchJSON('meta'), fetchJSON('skills'), fetchJSON('supports'), fetchJSON('monsters'), fetchJSON('classes'), fetchJSON('uniques'),
    ]);
  }
  loadAll().then(function (res) {
    var meta = res[0], skills = res[1] || [], supports = res[2] || [], monsters = res[3] || [], classes = res[4] || [], uniques = res[5] || [];
    DB.meta = meta;

    if (!skills.length && !monsters.length && !supports.length && !classes.length && !uniques.length) {
      el.rescount.textContent = '';
      el.grid.innerHTML = '';
      el.empty.hidden = false;
      el.empty.innerHTML = '<h3>The database could not load</h3><p>Refresh the page to try again. If it is still unavailable, please check back later.</p>';
      el.filters.innerHTML = '';
      el.filters.hidden = true;
      return;
    }

    DB.all = []
      .concat(skills.map(function (s) { return tag(s, 'skill'); }))
      .concat(supports.map(function (s) { return tag(s, 'support'); }))
      .concat(uniques.map(function (u) { return tag(u, 'unique'); }))
      .concat(monsters.map(function (m) { return tag(m, 'monster'); }))
      .concat(classes.map(function (c) { return tag(c, 'class'); }));

    if (meta) {
      if (meta.sample) {
        el.banner.innerHTML = '<div class="databanner"><span class="tag">Sample data</span><span>This preview contains sample entries. Use the published database for current game data.</span></div>';
      }
      if (meta.generatedAt) {
        var d = new Date(meta.generatedAt);
        el.genstamp.textContent = 'generated ' + (isNaN(d) ? meta.generatedAt : d.toISOString().slice(0, 10)) + (meta.version ? ' · v' + meta.version : '');
      }
    }

    initFromURL();
    renderTabs();
    render();
    window.addEventListener('popstate', function () { initFromURL(); renderTabs(); render(); syncDrawerFromURL(); });
    syncDrawerFromURL();
  });

  function tag(e, type) { e.type = type; return e; }

  // ---- skill clips: the skill itself, cast in the game by the game ---------
  // A generated index (media/clips/index.json: built by the capture harness,
  // pulled in at deploy beside the site's films) names every skill that has a
  // clip. Each registers with the site cinema as `skill:<id>`, so the drawer's
  // loop opens in the theater with one click. No index, no clips: the drawer
  // leads with the facts, as it always has.
  var CLIPS = {};
  function clipURL(p) { return window.HWCinema ? window.HWCinema.url(p) : '../' + p; }
  fetch('../media/clips/index.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; })
    .then(function (ix) {
      if (!ix || !ix.clips) return;
      Object.keys(ix.clips).forEach(function (id) {
        var c = ix.clips[id];
        CLIPS[id] = c;
        if (window.HWCinema) window.HWCinema.register('skill:' + id, {
          title: (c.name || id) + ' · in the game', aspect: c.aspect || ix.aspect || 16 / 9, duration: c.duration,
          sources: c.sources, poster: c.poster, loop: true, silent: true, record: false,
          exit: { kind: 'fade' }, words: { next: 'Click to close', nextTouch: 'Tap to close' },
        });
      });
      /* a drawer opened before the index landed learns its clip now */
      if (selType === 'skill' && selId && CLIPS[selId] && !el.drawer.hidden) {
        el.drawer.querySelector('.dbody').insertAdjacentHTML('afterbegin', clipHTML(find(selType, selId)));
        mountClip();
      }
    });
  function clipHTML(e) {
    var c = CLIPS[e.id];
    if (!c || !c.sources || !c.sources.length) return '';
    return '<div class="dclip"><button class="dclip-v" type="button" data-cinema="skill:' + esc(e.id) + '" aria-label="Watch ' + esc(e.name) + ' in the theater">' +
      '<video muted loop playsinline preload="none"' + (c.poster ? ' poster="' + esc(clipURL(c.poster)) + '"' : '') + '>' +
      c.sources.map(function (s) { return '<source src="' + esc(clipURL(s.src)) + '"' + (s.type ? ' type="' + esc(s.type) + '"' : '') + '>'; }).join('') +
      '</video></button><div class="dportcap">cast in the game, by the game</div></div>';
  }
  var clip = null, clipObserver = null, clipVisible = false, clipCovered = document.documentElement.classList.contains('hwcine-covered'), clipAway = false;
  function syncClip() {
    if (!clip) return;
    if (!clipVisible || clipCovered || clipAway || document.hidden || !selId || el.drawer.hidden) { clip.pause(); return; }
    if (clip.paused) { var playing = clip.play(); if (playing && playing.catch) playing.catch(function () {}); }
  }
  function releaseClip() {
    if (clipObserver) { clipObserver.disconnect(); clipObserver = null; }
    if (clip) { clip.pause(); clip.removeAttribute('src'); clip.querySelectorAll('source').forEach(function (source) { source.removeAttribute('src'); }); clip.load(); }
    clip = null; clipVisible = false;
  }
  function mountClip() {
    clip = el.drawer.querySelector('.dclip video');
    if (!clip) return;
    clip.muted = true;
    if (typeof IntersectionObserver !== 'function') { clipVisible = true; syncClip(); return; }
    clipObserver = new IntersectionObserver(function (entries) { clipVisible = entries[0].isIntersecting; syncClip(); });
    clipObserver.observe(clip);
  }
  document.addEventListener('visibilitychange', syncClip);
  document.addEventListener('hw:cinema-coverage', function (event) { clipCovered = event.detail.covered; syncClip(); });
  window.addEventListener('pagehide', function () { clipAway = true; syncClip(); });
  window.addEventListener('pageshow', function () { clipAway = false; syncClip(); });

  // ---- URL state ----------------------------------------------------------
  function initFromURL() {
    var p = new URLSearchParams(location.search);
    state.type = p.get('type') || 'all';
    state.q = p.get('q') || '';
    el.q.value = state.q;
    if (!TYPE_LABEL[state.type]) state.type = 'all';
  }
  function pushURL(replace) {
    var p = new URLSearchParams();
    if (state.type !== 'all') p.set('type', state.type);
    if (state.q) p.set('q', state.q);
    var sel = currentDetailId();
    if (sel) { p.set('type', selType || state.type); p.set('id', sel); }
    var url = location.pathname + (p.toString() ? '?' + p.toString() : '');
    history[replace ? 'replaceState' : 'pushState']({}, '', url);
  }

  // ---- tabs ---------------------------------------------------------------
  function counts() {
    var c = { all: DB.all.length, skill: 0, support: 0, unique: 0, monster: 0, class: 0 };
    DB.all.forEach(function (e) { c[e.type]++; });
    return c;
  }
  function renderTabs() {
    var c = counts();
    el.sort.querySelector('[value="recommended"]').textContent = state.type === 'all' || state.type === 'skill' ? 'Learnable first (A–Z)' : 'Recommended (A–Z)';
    var order = ['all', 'skill', 'support', 'unique', 'monster', 'class'];
    el.tabs.innerHTML = order.map(function (t) {
      return '<button role="tab" data-type="' + t + '" aria-selected="' + (state.type === t) + '">' +
        TYPE_LABEL[t] + '<span class="n">' + (c[t] || 0) + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(el.tabs.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        if (state.type === b.getAttribute('data-type')) return;
        state.type = b.getAttribute('data-type');
        state.tags.clear(); state.dmg.clear(); state.faction.clear();
        state.acquisition.clear(); state.drops.clear();
        pushURL(); renderTabs(); render();
        el.tabs.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
      });
    });
    revealActiveTab();
  }
  function revealActiveTab() {
    var tab = el.tabs.querySelector('[aria-selected="true"]');
    if (!tab) return;
    var box = tab.getBoundingClientRect(), rail = el.tabs.getBoundingClientRect();
    if (box.left < rail.left) el.tabs.scrollLeft -= rail.left - box.left;
    else if (box.right > rail.right) el.tabs.scrollLeft += box.right - rail.right;
  }

  // ---- filters (context aware) -------------------------------------------
  function pool() { return state.type === 'all' ? DB.all : DB.all.filter(function (e) { return e.type === state.type; }); }
  function uniqVals(items, fn) {
    var s = {};
    items.forEach(function (it) { (fn(it) || []).forEach(function (v) { if (v) s[v] = (s[v] || 0) + 1; }); });
    return Object.keys(s).sort(function (a, b) { return s[b] - s[a] || a.localeCompare(b); });
  }
  var compactFilters = window.matchMedia('(max-width:1050px)'), filtersOpen = null, filterType = null;
  function fitFilters() {
    var panel = el.filters.querySelector('.filter-panel');
    if (panel && filtersOpen === null) panel.open = !compactFilters.matches;
    revealActiveTab();
  }
  compactFilters.addEventListener('change', fitFilters);
  // Keep the controls mounted while results change: focus, scroll position and
  // the reader's open groups should survive every selection and search.
  el.filters.addEventListener('click', function (event) {
    if (event.target.closest('.filter-summary')) {
      filtersOpen = !el.filters.querySelector('.filter-panel').open;
      return;
    }
    var b = event.target.closest('.facet button');
    if (b) {
      var set = state[b.dataset.set], v = b.dataset.val;
      if (set.has(v)) set.delete(v); else set.add(v);
      render();
    } else if (event.target.closest('#clearf')) {
      state.tags.clear(); state.dmg.clear(); state.faction.clear(); state.acquisition.clear(); state.drops.clear(); render();
    }
  });
  function renderFilters() {
    if (filterType === state.type) { syncFilters(); return; }
    filterType = state.type;
    var p = pool(), html = '';
    var showSkillish = state.type === 'skill' || state.type === 'support' || state.type === 'all';
    var showMonster = state.type === 'monster';

    if (showSkillish) {
      if (state.type !== 'support') {
        html += facetGroup('Acquisition', 'acquisition', ['Learnable', 'Not directly learnable'], '');
        html += facetGroup('Memory drops', 'drops', ['Drop eligible', 'Not in drop pool'], '');
      }
      var tags = uniqVals(DB.all.filter(function (e) { return e.type === 'skill' || e.type === 'support'; }), function (e) { return e.type === 'support' ? supportRules(e).requiresTags.concat(supportRules(e).excludeTags) : e.tags; });
      if (tags.length) html += facetGroup(state.type === 'support' ? 'Art tags' : 'Tags', 'tags', tags, '');
      if (state.type === 'support' || state.type === 'all') html += '<p class="filter-help">Inscription tags match the art you want to mutate. Some inscriptions also need a specific mechanic. Search <code>tag:spell</code> to use the same rules.</p>';
      var dts = uniqVals(p.filter(function (e) { return e.type === 'skill'; }), function (e) { return e.damageTypes; });
      if (dts.length) html += facetGroup('Damage', 'dmg', dts, 'dt');
    }
    if (showMonster) {
      var facs = uniqVals(p, function (e) { return e.faction ? [e.faction] : []; });
      if (facs.length) html += facetGroup('Faction', 'faction', facs, '');
      var mtags = uniqVals(p, function (e) { return e.tags; });
      if (mtags.length) html += facetGroup('Tags', 'tags', mtags, '');
    }
    el.filters.hidden = !html;
    el.filters.innerHTML = html ? '<details class="filter-panel"' + ((filtersOpen === null ? !compactFilters.matches : filtersOpen) ? ' open' : '') + '>' +
      '<summary class="filter-summary"><span>Refine results<small class="filter-status"></small></span><span class="filter-chevron" aria-hidden="true"></span></summary>' +
      '<div class="filter-body">' + html + '<button type="button" class="clearf" id="clearf">Clear filters</button></div></details>' : '';
    syncFilters();
  }
  function syncFilters() {
    var count = state.tags.size + state.dmg.size + state.faction.size + state.acquisition.size + state.drops.size;
    var status = el.filters.querySelector('.filter-status');
    if (status) status.textContent = count ? count + ' selected' : 'Narrow your search';
    el.filters.querySelectorAll('.facet button').forEach(function (b) { b.setAttribute('aria-pressed', state[b.dataset.set].has(b.dataset.val)); });
    el.filters.querySelectorAll('[data-filter-count]').forEach(function (badge) { var n = state[badge.dataset.filterCount].size; badge.textContent = n ? n + ' selected' : ''; });
    var clear = el.filters.querySelector('#clearf');
    if (clear) clear.disabled = !count;
  }
  function facetGroup(title, setName, vals, cls) {
    var set = state[setName];
    return '<details class="grp" open><summary>' + esc(title) + '<span data-filter-count="' + setName + '"></span><span class="filter-chevron" aria-hidden="true"></span></summary><div class="facet" role="group" aria-label="' + esc(title) + '">' + vals.map(function (v) {
      var label = setName === 'tags' ? formatTag(v) : v;
      return '<button type="button" class="' + cls + '" data-set="' + setName + '" data-val="' + esc(v) + '" aria-pressed="' + set.has(v) + '">' + esc(label) + '</button>';
    }).join('') + '</div></details>';
  }

  // ---- filter + render grid ----------------------------------------------
  function matches(e) {
    if (state.q && !matchesQuery(e, state.q)) return false;
    if (state.tags.size) {
      if (e.type === 'support') { if (!supportMatchesTags(e, Array.from(state.tags))) return false; }
      else { var et = new Set(e.tags || []); for (var t of state.tags) if (!et.has(t)) return false; }
    }
    if (state.acquisition.size && (e.type !== 'skill' || !state.acquisition.has(skillAcquisition(e).learnable ? 'Learnable' : 'Not directly learnable'))) return false;
    if (state.drops.size && (e.type !== 'skill' || !state.drops.has(skillAcquisition(e).droppable ? 'Drop eligible' : 'Not in drop pool'))) return false;
    if (state.dmg.size) { var ed = new Set(e.damageTypes || []); for (var d of state.dmg) if (!ed.has(d)) return false; }
    if (state.faction.size) { if (!state.faction.has(e.faction)) return false; }
    return true;
  }
  var mountedCards = new Map(), resultKey = null;
  function render() {
    renderFilters();
    var items = pool().filter(matches);
    items.sort(function (a, b) { return compareEntries(a, b, state.sort); });
    el.rescount.textContent = items.length + ' result' + (items.length === 1 ? '' : 's') +
      (state.type === 'all' ? '' : ' · ' + TYPE_LABEL[state.type]);
    el.empty.hidden = items.length !== 0;
    var nextKey = items.map(function (e) { return e.type + ':' + e.id; }).join('|');
    if (nextKey === resultKey) return;
    resultKey = nextKey;
    clearReading();
    var nextCards = new Map(), cursor = el.grid.firstElementChild, additions = new Map();
    var missing = items.filter(function (e) { return !mountedCards.has(e.type + ':' + e.id); });
    if (missing.length) {
      var template = document.createElement('template'); template.innerHTML = missing.map(card).join('');
      Array.from(template.content.children).forEach(function (node, i) { additions.set(missing[i].type + ':' + missing[i].id, node); });
    }
    // Reuse surviving pictures, painted portraits and event targets. Keep only
    // the current results, never a hidden cache of every inspected filter.
    items.forEach(function (e) {
      var key = e.type + ':' + e.id, node = mountedCards.get(key) || additions.get(key);
      if (node !== cursor) el.grid.insertBefore(node, cursor); else cursor = cursor.nextElementSibling;
      nextCards.set(key, node);
    });
    mountedCards.forEach(function (node, key) { if (!nextCards.has(key)) node.remove(); });
    mountedCards = nextCards;
    paintCardPortraits();
    window.HWIcons?.watch(el.grid);
  }
  el.grid.addEventListener('click', function (event) {
    var card = event.target.closest('.card');
    if (card) { clearReading(); openDetail(card.dataset.type, card.dataset.id); }
  });
  function card(e) {
    var ac = accent(e);
    var tags = (e.tags || []).slice(0, 4).map(function (t) { return '<span class="t">' + esc(formatTag(t)) + '</span>'; }).join('');
    var meta = cardMeta(e);
    if (e.type === 'skill') {
      var source = skillAcquisition(e);
      tags = '<span class="t acquisition' + (source.learnable ? '' : ' other') + '">' + (source.learnable ? 'Learnable' : 'Not directly learnable') + '</span>' + tags;
    }
    // Monster cards wear their portrait (painted lazily as they scroll in).
    var port = '';
    if (e.type === 'monster' && portraitsReady()) {
      var px = Math.round(PORTRAIT.card * portraitOS());
      port = '<canvas class="mport" data-mport="' + esc(e.id) + '" width="' + px + '" height="' + px + '" aria-hidden="true"></canvas>';
    }
    var icon=window.HWIcons&&['skill','support','unique'].includes(e.type)?window.HWIcons.html(e,e.type):'';
    var description = cardDescription(e), descId = 'read-' + e.type + '-' + e.id;
    return '<div class="card-entry' + (description ? ' has-description' : '') + '"><button class="card' + (port ? ' has-port' : '') + (icon?' has-icon':'') + '" data-type="' + e.type + '" data-id="' + esc(e.id) + '" style="--accent:' + ac + '">' +
      port + icon +
      '<div class="cname"><span class="dot" style="background:' + ac + '"></span>' + esc(e.name) +
      '<span class="kindpill">' + (KIND_LABEL[e.type] || e.type) + '</span></div>' +
      '<div class="cdesc" id="' + esc(descId) + '"><div class="cdesc-copy">' + description + '</div></div>' +
      (tags ? '<div class="ctags">' + tags + '</div>' : '') +
      (meta ? '<div class="cmeta">' + meta + '</div>' : '') +
      '</button>' + (description ? '<button type="button" class="card-read" aria-expanded="false" aria-controls="' + esc(descId) + '">Read description</button>' : '') + '</div>';
  }

  function compatibilityHTML(e) {
    var rules = supportRules(e), lines = [];
    lines.push('<b>Art tags:</b> ' + (rules.requiresTags.length ? 'any of ' + rules.requiresTags.map(function (t) { return esc(formatTag(t)); }).join(', ') : 'no tag requirement'));
    if (rules.excludeTags.length) lines.push('<b>Excludes:</b> ' + rules.excludeTags.map(function (t) { return esc(formatTag(t)); }).join(', '));
    if (rules.requiresMechanisms.length) lines.push('<b>Also needs:</b> ' + rules.requiresMechanisms.map(function (name) { return esc(formatMechanism(name)); }).join(', '));
    return '<p class="compatibility">' + lines.join('<br>') + '</p>';
  }
  function skillLabel(id) {
    var skill = find('skill', id);
    return skill ? skill.name : cap(humanWords(id));
  }
  function cardDescription(e) {
    var text = e.description ? '<p>' + esc(e.description) + '</p>' : '';
    if (e.type === 'support') text += compatibilityHTML(e);
    if (e.type === 'unique') text += '<ul>' + (e.mods || []).map(function (mod) { return '<li>' + esc(mod.text) + '</li>'; }).join('') + '</ul>' + (e.flavor ? '<p>' + esc(e.flavor) + '</p>' : '');
    if (e.type === 'monster' && e.skills && e.skills.length) text += '<p>Arts: ' + e.skills.map(function (id) { return esc(skillLabel(id)); }).join(', ') + '.</p>';
    return text;
  }

  // Unfold the actual card, including unique modifiers and support rules.
  // Only the active description is measured; thousands of cards stay cheap.
  var reading = null, readingTimer = null, closeReadingTimer = null;
  var readingObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(function () { if (reading) setReading(reading, true); }) : null;
  function setReading(card, open) {
    if (!card) return;
    var body = card.querySelector('.cdesc'), copy = card.querySelector('.cdesc-copy');
    card.classList.toggle('is-reading', open);
    body.style.height = open ? Math.max(43.2, copy.scrollHeight) + 'px' : '';
    var control = card.parentElement.querySelector('.card-read');
    if (control) { control.setAttribute('aria-expanded', String(open)); control.textContent = open ? 'Close description' : 'Read description'; }
  }
  function clearReading() {
    clearTimeout(readingTimer); clearTimeout(closeReadingTimer);
    if (readingObserver) readingObserver.disconnect();
    setReading(reading, false); reading = null;
  }
  function readCard(card) {
    clearTimeout(readingTimer); clearTimeout(closeReadingTimer);
    if (reading && reading !== card) setReading(reading, false);
    reading = card; setReading(card, true);
    if (readingObserver) { readingObserver.disconnect(); readingObserver.observe(card.querySelector('.cdesc-copy')); }
  }
  el.grid.addEventListener('pointerover', function (event) {
    if (event.pointerType === 'touch' || !matchMedia('(hover:hover)').matches) return;
    var card = event.target.closest('.card');
    if (!card || card.contains(event.relatedTarget)) return;
    clearTimeout(readingTimer); clearTimeout(closeReadingTimer);
    readingTimer = setTimeout(function () { readCard(card); }, 120);
  });
  el.grid.addEventListener('pointerout', function (event) {
    var card = event.target.closest('.card');
    if (!card || card.contains(event.relatedTarget)) return;
    clearTimeout(readingTimer);
    if (card.parentElement.contains(document.activeElement)) return;
    closeReadingTimer = setTimeout(clearReading, 180);
  });
  el.grid.addEventListener('focusin', function (event) { if (event.target.matches('.card')) readCard(event.target); });
  el.grid.addEventListener('focusout', function (event) {
    var entry = event.target.closest('.card-entry');
    if (entry && !entry.contains(event.relatedTarget)) closeReadingTimer = setTimeout(clearReading, 180);
  });
  el.grid.addEventListener('click', function (event) {
    var control = event.target.closest('.card-read');
    if (!control) return;
    var card = control.parentElement.querySelector('.card');
    if (reading === card) clearReading(); else readCard(card);
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') clearReading(); });
  window.addEventListener('resize', function () { if (reading) setReading(reading, true); });

  // ---- monster portraits (the game's own painters) -------------------------
  function paintMonsterCanvas(cv, size) {
    if (!portraitsReady()) return;
    var m = find('monster', cv.getAttribute('data-mport'));
    if (!m || !m.raw) return;
    try {
      window.HWPortraits.paintMonsterRow(cv, m,
        function (id) { return find('monster', id); }, { size: size });
    } catch (err) { /* a portrait must never break the catalog */ }
  }
  var portObserver = null, paintedPortraits = new WeakSet();
  function paintCardPortraits() {
    if (portObserver) { portObserver.disconnect(); portObserver = null; }
    var canvases = Array.from(el.grid.querySelectorAll('canvas.mport')).filter(function (canvas) { return !paintedPortraits.has(canvas); });
    if (!canvases.length || !portraitsReady()) return;
    if (typeof IntersectionObserver !== 'function') {
      canvases.forEach(function (c) { paintMonsterCanvas(c, PORTRAIT.card); paintedPortraits.add(c); });
      return;
    }
    portObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        portObserver.unobserve(en.target);
        paintMonsterCanvas(en.target, PORTRAIT.card);
        paintedPortraits.add(en.target);
      });
    }, { rootMargin: '200px' });
    Array.prototype.forEach.call(canvases, function (c) { portObserver.observe(c); });
  }
  function cardMeta(e) {
    if(e.type==='unique')return '<span>'+esc(e.baseName||e.category||'Unique')+'</span>';
    if (e.type === 'monster') {
      var b = [];
      if (e.life != null) b.push('<span><b>' + e.life + '</b> life</span>');
      if (e.faction) b.push('<span>' + esc(e.faction) + '</span>');
      if (e.xp != null) b.push('<span><b>' + e.xp + '</b> xp</span>');
      return b.join('');
    }
    if (e.type === 'class') {
      var a = e.attributes || {}; var keys = Object.keys(a).sort(function (x, y) { return a[y] - a[x]; }).slice(0, 3);
      return keys.map(function (k) { return '<span><b>' + a[k] + '</b> ' + k.slice(0, 3) + '</span>'; }).join('');
    }
    var m = [];
    if (e.manaCost != null) m.push('<span><b>' + e.manaCost + '</b> mana</span>');
    if (e.cooldown) m.push('<span><b>' + e.cooldown + 's</b> cd</span>');
    if (e.castMode && e.castMode !== 'default') m.push('<span>' + esc(e.castMode) + '</span>');
    return m.join('');
  }

  // ---- detail drawer ------------------------------------------------------
  var selType = null, selId = null, drawerCloseTimer = 0, drawerFrame = 0;
  function currentDetailId() { return selId; }
  function find(type, id) { return DB.all.find(function (e) { return e.type === type && e.id === id; }); }

  function openDetail(type, id, fromURL) {
    var e = find(type, id); if (!e) return;
    if (selType === type && selId === id && !el.drawer.hidden) return;
    clearTimeout(drawerCloseTimer); cancelAnimationFrame(drawerFrame); releaseClip();
    selType = type; selId = id;
    var ac = accent(e);
    el.drawer.innerHTML = detailHTML(e, ac);
    var dcv = el.drawer.querySelector('canvas.mport-detail');
    if (dcv) paintMonsterCanvas(dcv, PORTRAIT.detail);
    el.drawer.hidden = false;
    window.HWIcons?.watch(el.drawer);
    mountClip();
    drawerFrame = requestAnimationFrame(function () { drawerFrame = 0; el.drawer.classList.add('open'); el.scrim.classList.add('open'); });
    document.body.style.overflow = 'hidden';
    el.drawer.querySelector('.close').addEventListener('click', closeDetail);
    var t = el.drawer.querySelector('#drawer-title'); if (t) t.focus && t.setAttribute('tabindex', '-1');
    if (!fromURL) pushURL();
  }
  function closeDetail() {
    if (!selId) return;
    clearTimeout(drawerCloseTimer); cancelAnimationFrame(drawerFrame); drawerFrame = 0; releaseClip();
    el.drawer.classList.remove('open'); el.scrim.classList.remove('open');
    document.body.style.overflow = '';
    selType = null; selId = null;
    drawerCloseTimer = setTimeout(function () { el.drawer.hidden = true; el.drawer.innerHTML = ''; }, 260);
    var p = new URLSearchParams();
    if (state.type !== 'all') p.set('type', state.type);
    if (state.q) p.set('q', state.q);
    history.pushState({}, '', location.pathname + (p.toString() ? '?' + p.toString() : ''));
  }
  el.scrim.addEventListener('click', closeDetail);
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !el.drawer.hidden) closeDetail(); });

  function detailHTML(e, ac) {
    var kv = [];
    function row(k, v) { if (v == null || v === '' || (Array.isArray(v) && !v.length)) return; kv.push('<dt>' + esc(k) + '</dt><dd>' + v + '</dd>'); }
    function badges(arr) { return '<div class="badges">' + arr.map(function (x) { return '<span class="badge">' + esc(x) + '</span>'; }).join('') + '</div>'; }

    row('ID', '<span class="mono">' + esc(e.id) + '</span>');
    if(e.type==='unique'){row('Base',esc(e.baseName||''));row('Category',esc(cap(humanWords(e.category||''))));row('Minimum item level',e.minIlvl);}
    if (e.tags && e.tags.length) row('Tags', badges(e.tags.map(formatTag)));
    if (e.type === 'skill' || e.type === 'support') {
      if (e.damageTypes && e.damageTypes.length) row('Damage types', badges(e.damageTypes));
      row('Mana cost', e.manaCost); row('Cooldown', e.cooldown != null ? e.cooldown + 's' : null);
      row('Use time', e.useTime != null ? e.useTime + 's' : null); row('Cast mode', formatDelivery(e.castMode));
      row('Delivery', formatDelivery(e.delivery));
      if (e.requirements) row('Requirements', badges(Object.keys(e.requirements).map(function (k) { return cap(k) + ' ' + e.requirements[k]; })));
      if (e.type === 'skill') {
        var source = skillAcquisition(e);
        row('Acquisition', source.learnable ? 'Learnable Art Memory' : 'Not directly learnable — retained for creatures, possession and other mechanics.');
        row('Memory drops', source.droppable ? 'Eligible after the applicable unlock and level requirements.' : 'Not in the normal Art Memory drop pool.');
      }
    }
    if (e.type === 'monster') {
      row('Faction', e.faction ? cap(humanWords(e.faction)) : null); row('AI', e.aiType ? cap(humanWords(e.aiType)) : null); row('Life', e.life); row('Move speed', e.moveSpeed);
      row('XP', e.xp); if (e.boss) row('Type', 'Boss'); if (e.skills && e.skills.length) row('Arts', badges(e.skills.map(skillLabel)));
    }
    if (e.type === 'class') {
      if (e.attributes) row('Attributes', badges(Object.keys(e.attributes).map(function (k) { return cap(k) + ' ' + e.attributes[k]; })));
      if (e.skills && e.skills.length) row('Signature arts', badges(e.skills.map(skillLabel)));
    }

    // The monster itself, drawn by the game's own painters; the drawer leads
    // with the creature, then the facts.
    var portrait = '';
    if (e.type === 'monster' && portraitsReady() && e.raw) {
      var px = Math.round(PORTRAIT.detail * portraitOS());
      portrait = '<div class="dportrait"><canvas class="mport-detail" data-mport="' + esc(e.id) + '" width="' + px + '" height="' + px + '"></canvas>' +
        '<div class="dportcap">as it walks the world, drawn by the game\'s own painters</div></div>';
    }

    return '<div class="dhead">' +
      (window.HWIcons&&['skill','support','unique'].includes(e.type)?window.HWIcons.html(e,e.type):'') +
      '<div class="titles"><div class="dk" style="color:' + ac + '">' + (KIND_LABEL[e.type] || e.type) + '</div>' +
      '<h2 id="drawer-title" tabindex="-1">' + esc(e.name) + '</h2>' +
      '<div class="idline">' + esc(e.id) + '</div></div>' +
      '<button class="close" aria-label="Close">✕</button></div>' +
      '<div class="dbody">' +
      portrait + (e.type === 'skill' ? clipHTML(e) : '') +
      (e.description ? '<p class="desc">' + esc(e.description) + '</p>' : '') +
      (e.type === 'support' ? compatibilityHTML(e) : '') +
      (e.type==='unique'?'<ul class="db-unique-mods">'+(e.mods||[]).map(function(m){return '<li>'+esc(m.text)+'</li>';}).join('')+'</ul>'+(e.flavor?'<p class="db-unique-flavor">'+esc(e.flavor)+'</p>':''):'') +
      '<dl class="kv">' + kv.join('') + '</dl>' +
      '<div class="dsub">Full entry</div>' +
      '<details class="raw" open><summary>raw data (exactly as authored in <span class="mono">src/data/</span>)</summary>' +
      '<pre class="json">' + highlight(e.raw != null ? e.raw : e) + '</pre></details>' +
      '</div>';
  }

  function syncDrawerFromURL() {
    var p = new URLSearchParams(location.search);
    var id = p.get('id'), type = p.get('type');
    if (id && type) openDetail(type, id, true);
    else if (!el.drawer.hidden) closeDetail();
  }

  // ---- JSON syntax highlight ---------------------------------------------
  function highlight(obj) {
    var json = JSON.stringify(obj, function (k, v) { return typeof v === 'function' ? '[fn]' : v; }, 2);
    if (json == null) return '';
    json = json.replace(/[&<>]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]; });
    return json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+\-]?\d+)?)/g,
      function (m) {
        var cls = 'n';
        if (/^"/.test(m)) cls = /:$/.test(m) ? 'k' : 's';
        else if (/true|false|null/.test(m)) cls = 'b';
        return '<span class="' + cls + '">' + m + '</span>';
      });
  }

  // ---- inputs -------------------------------------------------------------
  var qt;
  el.q.addEventListener('input', function () {
    clearTimeout(qt);
    qt = setTimeout(function () { state.q = el.q.value.trim(); pushURL(true); render(); }, 140);
  });
  el.sort.addEventListener('change', function () { state.sort = el.sort.value; render(); });
})();
