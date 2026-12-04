'use strict';
/* Spelarstats i flikar (godkänd idé 30/11): Poäng · Zoner · Spelaranalys · Målvakter · Formtrend.
   Varje flik är en egen sida i full bredd. Inbäddningar (?embed=…) påverkas inte. */
(function () {
  if (new URLSearchParams(location.search).get('embed')) { document.documentElement.classList.add('eh-tabs-ready'); return; }
  const $ = (s) => document.querySelector(s);
  const TABS = [
    // Spelaranalys ligger under rinkarna på Zoner-sidan; fliken hoppar dit.
    ['zones', 'Zoner', 'Zones', ['.rinkgrid', '#teamAgainst', '.eh-lock-cta', '.eh-analysis-cta', '#analysis', '#formations', '.portraitpanel']],
    ['analysis', 'Spelaranalys', 'Player analysis', [], 'zones', '#analysis'],
    ['goalies', 'Målvakter', 'Goalies', ['#goalies']],
    ['formtrend', 'Formtrend', 'Form trend', ['#formtrend']],
    ['points', 'Poängligan', 'Points', ['#points', '.points-side']],
  ];
  const en = () => window.__ehLang?.() === 'en';
  /** Scrolla till ett element, även när sidan ligger i sajtens iframe (då scrollar föräldern). */
  function scrollToEl(el, offset = 8) {
    if (!el) return;
    try {
      const fr = window.frameElement;
      if (fr && window.parent !== window) {
        const top = window.parent.scrollY + fr.getBoundingClientRect().top + el.getBoundingClientRect().top - 88;
        window.parent.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        return;
      }
    } catch {}
    window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - offset, behavior: 'smooth' });
  }
  function show(id, push) {
    const clicked = TABS.find((t) => t[0] === id) || TABS[0];
    const tab = clicked[4] ? TABS.find((t) => t[0] === clicked[4]) : clicked;
    document.documentElement.dataset.tab = tab[0];
    leaderCards(tab[0]);
    for (const t of TABS) for (const sel of t[3]) document.querySelectorAll(sel).forEach((el) => { el.hidden = t !== tab; });
    // Spelaranalys: hoppa ner dit. Andra flikar (t.ex. Zoner): upp till flikraden.
    if (push) setTimeout(() => {
      const first = { zones: '#zones', goalies: '#goalies', formtrend: '#formtrend', points: '.points-page' }[tab[0]];
      const nav = $('.viewbar'), sticky = nav && getComputedStyle(nav).position === 'sticky' ? nav.offsetHeight + 12 : 8;
      const target = clicked[0] === 'analysis' && document.documentElement.classList.contains('eh-locked') ? $('.eh-analysis-cta') : $(clicked[5] || first);
      scrollToEl(target, sticky);
    }, 60);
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
  /** Loggor har olika mycket färg (Djurgården är tunn och ljus, Luleå mörk och fylld). Räkna fram en faktor så att alla syns lika mycket i bakgrunden. */
  const alphaCache = new Map();
  function logoBoost(url) {
    if (!url) return Promise.resolve(1);
    if (!alphaCache.has(url)) alphaCache.set(url, new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = c.height = 100;
          const g = c.getContext('2d'), k = 100 / Math.max(im.naturalWidth || 1, im.naturalHeight || 1);
          g.drawImage(im, 0, 0, im.naturalWidth * k, im.naturalHeight * k);
          const d = g.getImageData(0, 0, 100, 100).data; let ink = 0;
          for (let i = 0; i < d.length; i += 4) ink += (d[i + 3] / 255) * (1 - (d[i] + d[i + 1] + d[i + 2]) / 765);
          ink = ink / 10000 * 100;
          res(Math.max(0.7, Math.min(2.2, 35 / Math.max(ink, 1))));
        } catch { res(1); }
      };
      im.onerror = () => res(1); im.src = url;
    }));
    return alphaCache.get(url);
  }
  /** Zonledarens logga fyller hela zonen (svagt), siffran står stort i mitten. */
  function bigLogos(svg) {
    if (!svg || svg.dataset.bigBusy) return;
    svg.dataset.bigBusy = '1';
    svg.querySelectorAll('.bg-logo').forEach((n) => n.remove());
    // Ett lag valt (eller en spelare): ingen logga i varje zon, bara en bredvid rinken.
    if (svg.id === 'playerRink') {
      const one = singleTeam();
      svg.classList.toggle('one-team', !!one);
      teamBadge(one);
      if (one) {
        // Siffra och etikett rakt ovanför namnet (ingen logga i zonen).
        svg.querySelectorAll('.zone-content').forEach((g) => {
          const name = g.querySelector('text.zone-name'); if (!name) return;
          g.classList.add('big-logo');
          g.querySelectorAll('text.zone-number,text.zone-metric').forEach((t) => t.setAttribute('x', name.getAttribute('x')));
        });
        delete svg.dataset.bigBusy; return;
      }
    }
    const paths = [...svg.querySelectorAll('path.zone')];
    const NS = 'http://www.w3.org/2000/svg';
    let defs = svg.querySelector('defs') || svg.insertBefore(document.createElementNS(NS, 'defs'), svg.firstChild);
    svg.querySelectorAll('.zone-content').forEach((g, i) => {
      const img = g.querySelector('image.zone-logo'), name = g.querySelector('text.zone-name');
      if (!img || !name) return;
      const cx = +img.getAttribute('x') + +img.getAttribute('width') / 2, cy = +img.getAttribute('y') + +img.getAttribute('height') / 2;
      const path = paths.find((p) => p.isPointInFill(new DOMPoint(cx, cy))) || paths.find((p) => p.isPointInFill(new DOMPoint(+name.getAttribute('x'), +name.getAttribute('y'))));
      if (!path) return;
      const b = path.getBBox(), id = `bg-${svg.id}-${i}`, size = path.dataset.zone === 'crease' ? b.width * 0.75 : Math.min(b.width, b.height) * 0.92;
      const clip = document.createElementNS(NS, 'clipPath'); clip.id = id; clip.classList.add('bg-logo');
      const cp = document.createElementNS(NS, 'path'); cp.setAttribute('d', path.getAttribute('d')); clip.appendChild(cp); defs.appendChild(clip);
      const big = document.createElementNS(NS, 'image');
      big.classList.add('bg-logo'); big.setAttribute('href', img.getAttribute('href'));
      // Mitt i zonen där texten står (bbox-mitten hamnar utanför i de sneda zonerna).
      const zid = path.dataset.zone || path.dataset.teamzone || path.dataset.goaliezone, zdef = Z.find((q) => q[0] === zid);
      const cx0 = zdef && zid !== 'crease' ? zdef[3] : b.x + b.width / 2, cy0 = zdef && zid !== 'crease' ? zdef[4] - 6 : b.y + b.height / 2;
      big.setAttribute('x', cx0 - size / 2); big.setAttribute('y', cy0 - size / 2);
      big.setAttribute('width', size); big.setAttribute('height', size); big.setAttribute('clip-path', `url(#${id})`);
      big.setAttribute('pointer-events', 'none'); big.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      path.after(big);
      logoBoost(img.getAttribute('href')).then((b) => { big.style.opacity = String(Math.min(0.32, 0.14 * b)); });
      g.classList.add('big-logo');
      const x = name.getAttribute('x');
      g.querySelectorAll('text.zone-number,text.zone-metric').forEach((t) => t.setAttribute('x', x));
    });
    delete svg.dataset.bigBusy;
  }
  function singleTeam() {
    const t = $('#zoneteam')?.value;
    if (t && t !== 'all') return t;
    return (typeof st !== 'undefined' && st.zp && st.zp.team) || null;
  }
  function teamBadge(team) {
    const main = $('#zones .zone-main');
    if (!main) return;
    let b = main.querySelector('.zone-team-badge');
    if (!team) { b?.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'zone-team-badge'; main.prepend(b); }
    const url = logo(team);
    b.innerHTML = (url ? `<img src="${url}" alt="">` : '') + `<span>${esc(team)}</span>`;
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
    ['goals', 'Mål', 'Goals', 'goals'], ['assists', 'Assist', 'Assists', 'assists'],
    ['pp_points', 'PP-poäng', 'PP points', 'pppoints'], ['plus_minus', 'Plus/minus', 'Plus/minus', 'plusminus'],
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
    side.innerHTML = `<div class="ps-head">${en() ? 'Leaders' : 'Topplistor'} · ${league === 'HA' ? 'HockeyAllsvenskan' : 'SHL'}</div>` + MINI.map(([f, sv, eng, stat]) => {
      const href = `/topplistor?stat=${stat}${league === 'HA' ? '&liga=ha' : ''}`;
      const top = all.slice().sort((a, b) => b[f] - a[f] || a.name.localeCompare(b.name, 'sv')).slice(0, 5);
      return `<a class="ps-card" href="${href}" target="_top"><h3>${en() ? eng : sv}<span>→</span></h3>${top.map((p, i) => `<div class="ps-row"><span class="ps-rank">${i + 1}</span>${logo(p.team) ? `<img src="${logo(p.team)}" alt="">` : '<span class="ps-nologo"></span>'}<span class="ps-name">${esc(p.name)}<small>${esc(p.team)}</small></span><b>${f === 'plus_minus' && p[f] > 0 ? '+' : ''}${p[f]}</b></div>`).join('')}</a>`;
    }).join('') + `<a class="ps-link" href="/topplistor" target="_top">${en() ? 'All leaderboards' : 'Alla topplistor'} →</a>`;
  }
  /** KOPIERA i Vem äger zonen?: en egen snygg grafik (ljus rink, siffra + namn per zon, lista, vattenmärke). */
  function loadImg(src) {
    return new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  }
  // Efternamn med prefix (Di Giuseppe, Van der …) hålls ihop.
  function surname(n) { const p = n.trim().split(/\s+/); let i = p.length - 1; while (i > 1 && /^(di|de|da|del|van|von|der|la|le|mac|st\.?)$/i.test(p[i - 1])) i--; return p.slice(i).join(' '); }
  /** Underlag för grafiken från "Vem äger zonen?". */
  function playerSpec() {
    const strength = playerZoneStrength(), min = +($('#playermin')?.value || 1), pctM = st.metric === 'pct';
    const team = singleTeam(), player = st.zp;
    const val = (r) => f(zoneVal(r), pctM ? 1 : pzP60() ? 2 : 0) + (pctM ? '%' : '');
    const rows = Z.map(([id, name, path, x, y]) => {
      let r;
      if (player) r = zs.find((z) => z.zone === id && z.strength === strength && zkey(z.player_name) === zkey(player.name) && zkey(z.team) === zkey(player.team));
      else r = rankZones(zsTeam().filter((z) => z.zone === id && z.strength === strength), st.metric, min)[0];
      if (r && !((+r.attempts || 0) > 0 || r.shots > 0)) r = null;
      return { id, name, path, x, y, r, value: r ? val(r) : null };
    });
    const league = st.league === 'HA' ? 'HOCKEYALLSVENSKAN' : 'SHL', metric = playerZoneMetricLabel();
    const tot = rows.reduce((a, z) => a + (z.r ? (+zoneVal(z.r) || 0) : 0), 0);
    return {
      rows, longValue: pctM || pzP60(), names: !player, zoneLogos: !team && !player, logoTeam: team || player?.team || null,
      head: player ? player.name : team ? team : (en() ? 'WHO OWNS THE ZONE?' : 'VEM ÄGER ZONEN?'),
      sub: [metric, player ? player.team.toUpperCase() : team ? '' : league, strength === '5v5' ? '5V5' : strength === 'pp' ? 'POWERPLAY' : '2026/27'].filter(Boolean).join(' · '),
      total: player && !pctM && !pzP60() ? `${en() ? 'TOTAL' : 'TOTALT'}: ${f(tot, 0)} ${metric}` : '',
    };
  }
  async function zoneGraphic(spec) {
    spec = spec || playerSpec();
    const W = 1080, H = 1350, S = 1.64, OX = 48, OY = 178;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    try { await Promise.all([document.fonts.load('800 60px "Barlow Condensed"'), document.fonts.load('italic 800 60px "Barlow Condensed"'), document.fonts.load('700 20px Inter')]); } catch {}
    const BC = '"Barlow Condensed", "Arial Narrow", sans-serif', NAVY = '#0b2a5b';
    const rows = spec.rows;
    // Bakgrund
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#f5f8fc'); bg.addColorStop(1, '#e4ebf4');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // Rubrik
    g.fillStyle = NAVY;
    const head = spec.head, sub = spec.sub;
    const li = spec.logoTeam ? await loadImg(logo(spec.logoTeam)) : null;
    if (li) {
      // En stor logga till vänster om rubriken, allt centrerat som ett block.
      const LS = 132, k = LS / Math.max(li.naturalWidth || 1, li.naturalHeight || 1), lw = (li.naturalWidth || 1) * k, lh = (li.naturalHeight || 1) * k;
      g.font = `800 74px ${BC}`; const tw = Math.max(g.measureText(head).width, (g.font = `800 42px ${BC}`, g.measureText(sub).width));
      const x0 = W / 2 - (LS + 28 + tw) / 2;
      g.drawImage(li, x0 + (LS - lw) / 2, 26 + (LS - lh) / 2, lw, lh);
      g.textAlign = 'left';
      g.font = `800 74px ${BC}`; g.fillText(head, x0 + LS + 28, 96);
      g.font = `800 42px ${BC}`; g.fillText(sub, x0 + LS + 28, 146);
    } else {
      g.textAlign = 'center';
      g.font = `800 78px ${BC}`; g.fillText(head, W / 2, 98);
      g.font = `800 44px ${BC}`; g.fillText(sub, W / 2, 152);
    }
    g.save(); g.translate(OX, OY); g.scale(S, S);
    const board = new Path2D('M120 25H480Q548 25 575 120V530H25V120Q52 25 120 25Z');
    g.fillStyle = '#ffffff'; g.fill(board); g.clip(board);
    // Svag rink i bakgrunden
    g.globalAlpha = 0.28; g.strokeStyle = '#c8102e'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 70); g.lineTo(600, 70); g.stroke();
    for (const cx of [145, 455]) { g.beginPath(); g.arc(cx, 220, 105, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(cx, 220, 6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#9fc3ea'; g.beginPath(); g.arc(300, 70, 40, 0, Math.PI); g.fill();
    g.strokeStyle = '#1d4f91'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 527); g.lineTo(600, 527); g.stroke();
    g.globalAlpha = 1;
    // Stora loggor i zonerna (inte när ett lag är valt)
    if (spec.zoneLogos) {
      const imgs = await Promise.all(rows.map((z) => (z.r ? loadImg(logo(z.r.team)) : null)));
      for (let i = 0; i < rows.length; i++) {
        const z = rows[i], im = imgs[i]; if (!im) continue;
        const p = new Path2D(z.path);
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'path'); t.setAttribute('d', z.path);
        let svg = document.getElementById('eh-measure');
        if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.id = 'eh-measure'; svg.setAttribute('viewBox', '0 0 600 540'); svg.style.cssText = 'position:absolute;left:-9999px;top:0;width:600px;height:540px;visibility:hidden'; document.body.appendChild(svg); }
        svg.appendChild(t); const b = t.getBBox(); t.remove();
        // Rätt format (ingen utsträckning). Framför mål: större logga, den klipps av zonen.
        const size = z.id === 'crease' ? b.width * 0.75 : Math.min(b.width, b.height) * 0.95;
        const k = size / Math.max(im.naturalWidth || 1, im.naturalHeight || 1), iw = (im.naturalWidth || 1) * k, ih = (im.naturalHeight || 1) * k;
        const cy = z.id === 'crease' ? b.y + b.height * 0.55 : b.y + b.height / 2;
        const boost = await logoBoost(im.src);
        g.save(); g.clip(p); g.globalAlpha = Math.min(0.34, 0.16 * boost);
        const cx0 = z.id === 'crease' ? b.x + b.width / 2 : z.x, cy1 = z.id === 'crease' ? cy : z.y - 6;
        g.drawImage(im, cx0 - iw / 2, cy1 - ih / 2, iw, ih);
        g.restore();
      }
    }
    // Zonlinjer med blått sken
    g.shadowColor = 'rgba(46,120,230,.55)'; g.shadowBlur = 10;
    g.strokeStyle = '#174a9c'; g.lineWidth = 3.2; g.lineJoin = 'round';
    rows.forEach((z) => g.stroke(new Path2D(z.path)));
    g.shadowBlur = 0;
    g.restore();
    g.save(); g.translate(OX, OY); g.scale(S, S); g.lineWidth = 4; g.strokeStyle = '#174a9c'; g.stroke(board); g.restore();
    // Siffror och namn
    rows.forEach((z) => {
      // Framför mål: lite längre ner så siffran inte går upp i målburen.
      const X = OX + z.x * S, Y = OY + (z.y - 8 + (z.id === 'crease' ? 10 : 0)) * S;
      g.textAlign = 'center';
      g.lineJoin = 'round';
      if (!z.r) { g.fillStyle = '#5b6b82'; g.font = `700 30px ${BC}`; g.fillText('—', X, Y + 10); return; }
      g.font = `italic 800 ${spec.longValue ? 50 : 60}px ${BC}`;
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 8; g.strokeText(z.value, X, Y + 8);
      g.fillStyle = NAVY; g.fillText(z.value, X, Y + 8);
      if (spec.names !== false) {
        const nm = surname(z.r.player_name);
        g.font = `800 31px ${BC}`;
        g.lineWidth = 7; g.strokeText(nm, X, Y + 42); g.fillText(nm, X, Y + 42);
      } else if (z.detail) {
        // En målvakt i fokus: underlaget i zonen under siffran (t.ex. 27/33 skott).
        g.font = `700 24px ${BC}`; g.fillStyle = '#33415c';
        g.lineWidth = 6; g.strokeText(z.detail, X, Y + 38); g.fillText(z.detail, X, Y + 38);
      }
    });
    // Lista under rinken
    const listTop = OY + 540 * S + 30;
    g.textAlign = 'left';
    if (spec.names !== false) {
      // Tre kolumner inom rinkens bredd: vänster kant, mitten, höger kant.
      const L = OX + 25 * S + 6, R = OX + 575 * S - 6, cols = 3, colW = (R - L) / cols;
      rows.forEach((z, i) => {
        const col = i % cols, cy = listTop + 4 + Math.floor(i / cols) * 37;
        if (!z.r) return;
        const v = z.value, full = z.r.player_name;
        g.font = `italic 800 32px ${BC}`; const w = g.measureText(v + ' ').width;
        let fs = 30; g.font = `800 ${fs}px ${BC}`;
        while (fs > 17 && w + g.measureText(full).width > colW - 12) { fs -= 1; g.font = `800 ${fs}px ${BC}`; }
        const tw = w + g.measureText(full).width;
        const x0 = col === 0 ? L : col === 1 ? W / 2 - tw / 2 : R - tw;
        g.textAlign = 'left';
        g.font = `italic 800 32px ${BC}`; g.fillStyle = '#1d5fbf'; g.fillText(v, x0, cy);
        g.font = `800 ${fs}px ${BC}`; g.fillStyle = NAVY; g.fillText(full, x0 + w, cy);
      });
    } else if (spec.stats?.length) {
      // Nyckeltal under rinken (en målvakt i fokus) + datum.
      const n = spec.stats.length, L = OX + 25 * S, R = OX + 575 * S, gap = 14, bw = (R - L - gap * (n - 1)) / n;
      spec.stats.forEach(([label, value], i) => {
        const x = L + i * (bw + gap), y = listTop - 6;
        g.fillStyle = '#ffffff'; g.strokeStyle = '#c9d6ea'; g.lineWidth = 2;
        g.beginPath(); g.roundRect(x, y, bw, 96, 14); g.fill(); g.stroke();
        g.textAlign = 'center'; g.fillStyle = '#4a5a74'; g.font = `700 20px ${BC}`;
        if ('letterSpacing' in g) g.letterSpacing = '1px';
        g.fillText(label.toUpperCase(), x + bw / 2, y + 30);
        if ('letterSpacing' in g) g.letterSpacing = '0px';
        g.fillStyle = NAVY; g.font = `italic 800 44px ${BC}`; g.fillText(value, x + bw / 2, y + 78);
      });
      if (spec.date) { g.textAlign = 'center'; g.fillStyle = '#4a5a74'; g.font = `600 20px ${BC}`; g.fillText(spec.date, W / 2, listTop + 122); }
    } else if (spec.total) {
      g.textAlign = 'center'; g.font = `800 36px ${BC}`; g.fillStyle = NAVY;
      g.fillText(spec.total, W / 2, listTop + 20);
    }
    // Vattenmärke: mörk list, vit text (en färg)
    g.fillStyle = '#e23636'; g.fillRect(0, H - 96, W, 96);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `800 58px ${BC}`;
    if ('letterSpacing' in g) g.letterSpacing = '5px';
    g.fillText('EXPECTEDHOCKEY.SE', W / 2, H - 28);
    return new Promise((res) => c.toBlob(res, 'image/png'));
  }
  function copyWith(btn, make, file) {
    btn.onclick = async () => {
      const original = btn.textContent; btn.disabled = true; btn.textContent = en() ? 'COPYING…' : 'KOPIERAR…';
      const png = make();
      const save = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await png); a.download = file; a.click(); };
      try {
        if (navigator.clipboard?.write && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); btn.textContent = en() ? 'COPIED' : 'KOPIERAD'; }
        else { await save(); btn.textContent = 'PNG SPARAD'; }
      } catch { try { await save(); btn.textContent = 'PNG SPARAD'; } catch { btn.textContent = 'FÖRSÖK IGEN'; } }
      setTimeout(() => { btn.disabled = false; btn.textContent = original; }, 1800);
    };
  }
  function zoneCopy() {
    const btn = document.querySelector('.copy-visual[data-copy-target="#playerRink"]');
    if (btn) copyWith(btn, () => zoneGraphic(), 'expectedhockey-zonledare.png');
    // Målvaktsrinken: samma grafik, underlaget kommer från målvaktsvyn.
    const gk = document.querySelector('.copy-visual[data-copy-target="#goalieRink"]');
    if (gk) copyWith(gk, () => zoneGraphic(window.EH_GK_SPEC?.()), 'expectedhockey-malvakter.png');
    window.EH_ZONE_GRAPHIC = zoneGraphic;
  }
  /** Poängligan: tydlig länk till Topplistor uppe vid rubriken. */
  function pointsHeadLink() {
    const head = $('#points .sectionhead');
    if (!head || head.querySelector('.points-head-link')) return;
    const a = document.createElement('a');
    a.className = 'points-head-link'; a.href = '/topplistor'; a.target = '_top';
    a.textContent = (en() ? 'ALL LEADERBOARDS' : 'TOPPLISTOR') + ' →';
    head.appendChild(a);
  }
  /** Målvaktsfliken: de fyra korten högst upp visar målvakter i stället för utespelare. */
  let gsFile = null;
  let matchSaves = null;
  async function goalieCards() {
    const box = $('#leaders');
    if (!box) return;
    const league = (typeof st !== 'undefined' && st.league) || 'SHL';
    if (!gsFile) {
      try { gsFile = await (await fetch('https://vgegubrohcaraocfgjog.supabase.co/storage/v1/object/public/graph-images/tools/leader-gamescore-2026-27.json', { cache: 'no-cache' })).json(); } catch { gsFile = { players: [], best: [] }; }
    }
    if (!matchSaves) {
      try { const r = await window.__ehRpc?.('get_goalie_match_saves_v5'); matchSaves = r?.ok ? await r.json() : []; } catch { matchSaves = []; }
    }
    if (document.documentElement.dataset.tab !== 'goalies') return;
    const gks = (window.GOALIE_DATA?.goalies || []).filter((g) => g.league === league && g.shots > 0);
    const maxGp = Math.max(1, ...gks.map((g) => +g.games || 0)), minGp = Math.max(3, Math.round(maxGp * 0.3));
    const gsPl = (gsFile.players || []).filter((p) => p.pos === 'G' && p.league === league && p.gp > 0);
    const maxGsGp = Math.max(1, ...gsPl.map((p) => p.gp)), minGsGp = Math.max(3, Math.round(maxGsGp * 0.3));
    const best = (gsFile.best || []).filter((b) => b.pos === 'G' && b.league === league);
    const top = (list, v) => list.slice().sort((a, b) => v(b) - v(a))[0];
    const sv = top(gks.filter((g) => g.games >= minGp), (g) => g.saves / g.shots);
    const gsm = top(gsPl.filter((p) => p.gp >= minGsGp), (p) => p.gs / p.gp);
    const bg = top(best, (b) => b.gs);
    const ms = (matchSaves || []).filter((r) => r.league === league)[0];
    const date = (d) => { const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }); };
    const card = (title, value, unit, name, team, meta) => `<article class="card gk-card"><div class="cardlabel">${title}</div><div class="cardvalue">${value}<small>${unit}</small></div>${logo(team) ? `<img class="cardlogo" src="${logo(team)}" alt="">` : ''}<div class="cardname">${esc(name)}</div><div class="cardteam">${esc(team)} · ${meta}</div></article>`;
    const empty = (title) => `<article class="card gk-card"><div class="cardlabel">${title}</div><div class="cardvalue">—</div><div class="small">Underlag saknas</div></article>`;
    box.innerHTML = [
      sv ? card('Räddnings %', f(sv.saves / sv.shots * 100, 1), '%', sv.name, sv.team, `${sv.games} matcher · minst ${minGp}`) : empty('Räddnings %'),
      gsm ? card('GameScore / match · målvakt', f(gsm.gs / gsm.gp, 2), 'GameScore', gsm.name, gsm.team, `${gsm.gp} matcher · minst ${minGsGp}`) : empty('GameScore / match'),
      bg ? card('Bästa match · GameScore', f(bg.gs, 1), 'GameScore', bg.name, bg.team, `${bg.svs} räddn. mot ${esc(bg.opponent)} · ${date(bg.date)}`) : empty('Bästa match'),
      ms ? card('Flest räddningar i en match', f(ms.saves, 0), 'RÄDDN.', ms.goalie_name, ms.team, `${ms.saves} av ${ms.shots} skott mot ${esc(ms.opponent)} · ${date(ms.match_date)}`) : empty('Flest räddningar i en match'),
    ].join('');
  }
  function leaderCards(tabId) {
    const box = $('#leaders');
    if (!box) return;
    if (!box.dataset.watch) {
      // Sidan ritar om korten (t.ex. vid ligabyte); på målvaktsfliken byts de tillbaka till målvakter.
      box.dataset.watch = '1';
      new MutationObserver(() => { if (document.documentElement.dataset.tab === 'goalies' && !box.querySelector('.gk-card')) goalieCards(); }).observe(box, { childList: true });
    }
    if (tabId === 'goalies') goalieCards();
    else if (box.querySelector('.gk-card') && typeof cards === 'function') cards();
  }
  /** Gratis: Poängligan, zonledare på mål och målvakternas räddningar/skott är öppna.
      Formtrend syns (Net xG, topp 3) men går inte att ändra. Spelaranalys, lagzoner och GSAx är låsta. */
  function freeAccess() {
    const locked = document.documentElement.classList.contains('eh-locked');
    // Spelaranalys: tydlig ruta med medlemskapen precis ovanför den låsta analysen.
    const an = $('#analysis');
    if (an && !document.querySelector('.eh-analysis-cta')) {
      const src = document.querySelector('.eh-lock-cta');
      const box = document.createElement('section');
      box.className = 'eh-analysis-cta';
      box.innerHTML = src ? src.innerHTML : '';
      const h = box.querySelector('.eh-lock-heading b'); if (h) h.textContent = '🔒 SPELARANALYS KRÄVER MEDLEMSKAP';
      const sub = box.querySelector('.eh-lock-heading span'); if (sub) sub.textContent = 'xG, xGF/xGA, Corsi och percentiler för alla spelare – välj ett medlemskap för att låsa upp.';
      box.addEventListener('click', (e) => { if (e.target.closest('button')) parent.postMessage({ type: 'eh-paywall' }, location.origin); });
      an.before(box);
    }
    const gk = $('#goalies'), ft = $('#formtrend');
    if (gk) gk.classList.remove('eh-lock-area');
    if (ft) { ft.classList.remove('eh-lock-area'); ft.classList.toggle('eh-view-only', locked); }
    if (ft && !ft.querySelector('.eh-view-shield')) {
      const sh = document.createElement('button');
      sh.type = 'button'; sh.className = 'eh-view-shield';
      sh.innerHTML = '<span>🔒 Välj egna spelare, lag och statistik med Andra kedjan</span>';
      sh.addEventListener('click', () => parent.postMessage({ type: 'eh-paywall' }, location.origin));
      ft.appendChild(sh);
    }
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
    window.addEventListener('eh-zoneteam', () => bigLogos($('#playerRink')));
    zoneCopy();
    pointsHeadLink();
    freeAccess();
    document.documentElement.classList.add('eh-tabs-ready');
    window.addEventListener('eh-access-change', freeAccess);
    setTimeout(freeAccess, 300);
    nav.setAttribute('role', 'tablist');
    nav.innerHTML = TABS.map(([id, sv, eng]) => `<a href="#${id}" role="tab" data-tab="${id}">${en() ? eng : sv}</a>`).join('');
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); show(a.dataset.tab, true); }));
    const start = location.hash.slice(1);
    show(TABS.some((t) => t[0] === start) ? start : 'zones', false);
  }
  window.EH_TABS = { show };
  build();
})();
