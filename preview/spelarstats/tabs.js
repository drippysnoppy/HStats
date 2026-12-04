'use strict';
/* Spelarstats i flikar (godkänd idé 30/11): Poäng · Zoner · Spelaranalys · Målvakter · Formtrend.
   Varje flik är en egen sida i full bredd. Inbäddningar (?embed=…) påverkas inte. */
(function () {
  if (new URLSearchParams(location.search).get('embed')) return;
  const $ = (s) => document.querySelector(s);
  const TABS = [
    ['points', 'Poängligan', 'Points', ['#points', '.points-side']],
    // Spelaranalys ligger under rinkarna på Zoner-sidan; fliken hoppar dit.
    ['zones', 'Zoner', 'Zones', ['.rinkgrid', '#teamAgainst', '.eh-lock-cta', '#analysis', '#formations', '.portraitpanel']],
    ['analysis', 'Spelaranalys', 'Player analysis', [], 'zones', '#analysis'],
    ['goalies', 'Målvakter', 'Goalies', ['#goalies']],
    ['formtrend', 'Formtrend', 'Form trend', ['#formtrend']],
  ];
  const en = () => window.__ehLang?.() === 'en';
  function show(id, push) {
    const clicked = TABS.find((t) => t[0] === id) || TABS[0];
    const tab = clicked[4] ? TABS.find((t) => t[0] === clicked[4]) : clicked;
    document.documentElement.dataset.tab = tab[0];
    for (const t of TABS) for (const sel of t[3]) document.querySelectorAll(sel).forEach((el) => { el.hidden = t !== tab; });
    if (clicked[5]) setTimeout(() => { const el = $(clicked[5]), nav = $('.viewbar'); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (nav ? nav.offsetHeight + 8 : 8), behavior: 'smooth' }); }, 60);
    document.querySelectorAll('.anchors a').forEach((a) => {
      const on = a.dataset.tab === clicked[0];
      a.classList.toggle('active', on);
      a.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (push) history.replaceState(null, '', '#' + clicked[0]);
    window.dispatchEvent(new Event('resize'));
    // Loggorna räknas ut när fliken syns (dolda rinkar har ingen storlek).
    setTimeout(() => document.querySelectorAll('svg.rink').forEach((svg) => { if (svg.getBoundingClientRect().width) bigLogos(svg); }), 30);
    if (tab[0] === 'zones') {
      // Öppna Slottet direkt så att topplistan till höger aldrig står tom.
      setTimeout(() => {
        const rink = $('#playerRink');
        if (rink && !rink.querySelector('.zone.selected')) rink.querySelector('[data-zone="slot"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }, 0);
    }
  }
  /** Zonfliken: rinken + förklaring till vänster, listan till höger; lagens två rinkar bredvid varandra. */
  function arrange() {
    const lay = $('#zones .rinklayout');
    if (lay && !lay.querySelector('.zone-main')) {
      const main = document.createElement('div'), side = document.createElement('aside');
      main.className = 'zone-main'; side.className = 'zone-side';
      main.append(...[$('#playerRink'), lay.querySelector('.rinklegend')].filter(Boolean));
      // "Vald spelare"-rutan under rinken, listan ensam till höger.
      main.append(...[$('#zonePlayerStats')].filter(Boolean));
      side.append(...[$('#zonedetail')].filter(Boolean));
      lay.append(main, side);
    }
    const grid = $('.rinkgrid'), against = $('#teamAgainst');
    if (grid && against && against.parentElement !== grid) { grid.appendChild(against); grid.classList.add('team-pair'); }
  }
  /** Zonledarens logga fyller hela zonen (svagt), siffran står stort i mitten. */
  function bigLogos(svg) {
    if (!svg || svg.dataset.bigBusy) return;
    svg.dataset.bigBusy = '1';
    svg.querySelectorAll('.bg-logo').forEach((n) => n.remove());
    const paths = [...svg.querySelectorAll('path.zone')];
    const NS = 'http://www.w3.org/2000/svg';
    let defs = svg.querySelector('defs') || svg.insertBefore(document.createElementNS(NS, 'defs'), svg.firstChild);
    svg.querySelectorAll('.zone-content').forEach((g, i) => {
      const img = g.querySelector('image.zone-logo'), name = g.querySelector('text.zone-name');
      if (!img || !name) return;
      const cx = +img.getAttribute('x') + +img.getAttribute('width') / 2, cy = +img.getAttribute('y') + +img.getAttribute('height') / 2;
      const path = paths.find((p) => p.isPointInFill(new DOMPoint(cx, cy))) || paths.find((p) => p.isPointInFill(new DOMPoint(+name.getAttribute('x'), +name.getAttribute('y'))));
      if (!path) return;
      const b = path.getBBox(), id = `bg-${svg.id}-${i}`, size = Math.min(b.width, b.height) * 0.92;
      const clip = document.createElementNS(NS, 'clipPath'); clip.id = id; clip.classList.add('bg-logo');
      const cp = document.createElementNS(NS, 'path'); cp.setAttribute('d', path.getAttribute('d')); clip.appendChild(cp); defs.appendChild(clip);
      const big = document.createElementNS(NS, 'image');
      big.classList.add('bg-logo'); big.setAttribute('href', img.getAttribute('href'));
      big.setAttribute('x', b.x + b.width / 2 - size / 2); big.setAttribute('y', b.y + b.height / 2 - size / 2);
      big.setAttribute('width', size); big.setAttribute('height', size); big.setAttribute('clip-path', `url(#${id})`);
      big.setAttribute('pointer-events', 'none'); big.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      path.after(big);
      g.classList.add('big-logo');
      const x = name.getAttribute('x');
      g.querySelectorAll('text.zone-number,text.zone-metric').forEach((t) => t.setAttribute('x', x));
    });
    delete svg.dataset.bigBusy;
  }
  function watchRinks() {
    document.querySelectorAll('svg.rink').forEach((svg) => {
      bigLogos(svg);
      new MutationObserver(() => { if (!svg.dataset.bigBusy && svg.getBoundingClientRect().width) requestAnimationFrame(() => bigLogos(svg)); }).observe(svg, { childList: true });
    });
  }
  /** Poängligan: topp 15 som standard, resten bakom en knapp; länk till Topplistor i botten. */
  function compactPoints() {
    const wrap = $('#points .tablewrap'), foot = $('#points .tablefoot');
    if (!wrap || wrap.dataset.compact) return;
    wrap.dataset.compact = '1';
    wrap.classList.add('is-compact');
    const bar = document.createElement('div');
    bar.className = 'points-more';
    bar.innerHTML = `<button type="button" class="points-toggle">${en() ? 'Show full list' : 'Visa hela listan'}</button><a class="points-toplist" href="/topplistor" target="_top">${en() ? 'All leaderboards' : 'Alla topplistor'} →</a>`;
    (foot || wrap).after(bar);
    bar.querySelector('.points-toggle').addEventListener('click', (e) => {
      const open = wrap.classList.toggle('is-compact') === false;
      e.currentTarget.textContent = open ? (en() ? 'Show top 15' : 'Visa topp 15') : (en() ? 'Show full list' : 'Visa hela listan');
    });
  }
  /** Poängsidan: tabellen som en del, små topplistor bredvid (mål, assist, PP-poäng, plus/minus). */
  const MINI = [
    ['goals', 'Mål', 'Goals'], ['assists', 'Assist', 'Assists'],
    ['pp_points', 'PP-poäng', 'PP points'], ['plus_minus', 'Plus/minus', 'Plus/minus'],
  ];
  function pointsSide() {
    let side = $('.points-side');
    const pts = $('#points');
    if (!pts) return;
    if (!side) {
      side = document.createElement('aside');
      side.className = 'points-side';
      pts.after(side);
      const wrap = document.createElement('div');
      wrap.className = 'points-page';
      pts.before(wrap); wrap.append(pts, side);
    }
    const league = (typeof st !== 'undefined' && st.league) || 'SHL';
    const merged = new Map();
    for (const r of (window.HOCKEY_DATA?.team_player_stats || [])) {
      if (r.league !== league) continue;
      const k = r.player_name;
      const m = merged.get(k) || { name: r.player_name, team: r.team, goals: 0, assists: 0, pp_points: 0, plus_minus: 0 };
      for (const f of ['goals', 'assists', 'pp_points', 'plus_minus']) m[f] += +r[f] || 0;
      m.team = r.team;
      merged.set(k, m);
    }
    const all = [...merged.values()];
    side.innerHTML = `<div class="ps-head">${en() ? 'Leaders' : 'Topplistor'} · ${league === 'HA' ? 'HockeyAllsvenskan' : 'SHL'}</div>` + MINI.map(([f, sv, eng]) => {
      const top = all.slice().sort((a, b) => b[f] - a[f] || a.name.localeCompare(b.name, 'sv')).slice(0, 5);
      return `<section class="ps-card"><h3>${en() ? eng : sv}</h3>${top.map((p, i) => `<div class="ps-row"><span class="ps-rank">${i + 1}</span>${logo(p.team) ? `<img src="${logo(p.team)}" alt="">` : '<span class="ps-nologo"></span>'}<span class="ps-name">${esc(p.name)}<small>${esc(p.team)}</small></span><b>${f === 'plus_minus' && p[f] > 0 ? '+' : ''}${p[f]}</b></div>`).join('')}</section>`;
    }).join('') + `<a class="ps-link" href="/topplistor" target="_top">${en() ? 'All leaderboards' : 'Alla topplistor'} →</a>`;
  }
  function build() {
    const nav = $('.anchors');
    if (!nav) return;
    arrange();
    watchRinks();
    compactPoints();
    pointsSide();
    // Byter man liga ritas tabellen om; topplistorna följer med.
    const tb = $('#tbody');
    if (tb) new MutationObserver(() => pointsSide()).observe(tb, { childList: true });
    // Klick på en spelare i poängligan visar hans zoner: byt till Zoner-fliken.
    $('#tbody')?.addEventListener('click', (e) => { if (e.target.closest('tr[data-pname]')) show('zones', true); });
    nav.setAttribute('role', 'tablist');
    nav.innerHTML = TABS.map(([id, sv, eng]) => `<a href="#${id}" role="tab" data-tab="${id}">${en() ? eng : sv}</a>`).join('');
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); if (!TABS.find((t) => t[0] === a.dataset.tab)[5]) window.scrollTo({ top: nav.getBoundingClientRect().top + scrollY - 8 }); show(a.dataset.tab, true); }));
    const start = location.hash.slice(1);
    show(TABS.some((t) => t[0] === start) ? start : 'points', false);
  }
  window.EH_TABS = { show };
  build();
})();
