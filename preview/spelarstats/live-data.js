'use strict';
// Hämtar Spelarstats-data direkt från databasen (uppdateras av nattpipelinen efter matcherna).
// Faller tillbaka på den frysta snapshoten om något går fel.
(function () {
  const URL_BASE = 'https://vgegubrohcaraocfgjog.supabase.co';
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZnZWd1YnJvaGNhcmFvY2Znam9nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMwMDQxMTYsImV4cCI6MjA4ODU4MDExNn0.VIZj80_DktkuIjCcS9uiygU1JNumavgLaIS2Q0Vtaao';
  const now = new Date();
  const start = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const SEASON = `${start}/${String((start + 1) % 100).padStart(2, '0')}`;
  const PREVIOUS_SEASON = `${start - 1}/${String(start % 100).padStart(2, '0')}`;
  const bust = Math.floor(Date.now() / 600000);
  // Inloggad medlem: använd sessionens token så medlemslåsta tabeller (lagzoner) kan läsas.
  function authToken() {
    try {
      const stores = [window.localStorage];
      try { if (window.parent !== window) stores.push(window.parent.localStorage); } catch (e) {}
      for (const st of stores) {
        for (let i = 0; i < st.length; i++) {
          const k = st.key(i);
          if (!/^sb-.*-auth-token$/.test(k)) continue;
          const v = JSON.parse(st.getItem(k) || 'null');
          const sess = v && (v.access_token ? v : v.currentSession || v.session);
          if (sess && sess.access_token && (!sess.expires_at || sess.expires_at * 1000 > Date.now())) return sess.access_token;
        }
      }
    } catch (e) {}
    return KEY;
  }

  async function fetchAll(table, select, filter = '', season = SEASON) {
    const out = [];
    for (let from = 0; ; from += 1000) {
      const res = await fetch(
        `${URL_BASE}/rest/v1/${table}?select=${select}&season=eq.${encodeURIComponent(season)}&order=id${filter}`,
        { headers: { apikey: KEY, Authorization: `Bearer ${authToken()}`, Range: `${from}-${from + 999}` } },
      );
      if (!res.ok) throw new Error(`${table} ${res.status}`);
      const rows = await res.json();
      out.push(...rows);
      if (rows.length < 1000) break;
    }
    return out;
  }

  // Formtrend-filen (xG per match) ligger bakom medlemskap i member-tools. Medlemmar läser den med sin token;
  // gratis får GameScore från den publika topplistefilen i stället.
  async function memberToolText(file) {
    const tok = authToken();
    if (tok && tok !== KEY) {
      const r = await fetch(`${URL_BASE}/storage/v1/object/authenticated/member-tools/tools/${file}?v=${bust}`, { headers: { apikey: KEY, Authorization: `Bearer ${tok}` } });
      if (r.ok) return r.text();
    }
    const pub = await fetch(`${URL_BASE}/storage/v1/object/public/graph-images/tools/${file}?v=${bust}`);
    if (pub.ok) return pub.text();
    throw new Error(file);
  }
  window.__ehMemberToolText = memberToolText;
  async function publicGsDb(file) {
    const league = file.startsWith('ha') ? 'HA' : 'SHL';
    const j = await (await fetch(`${URL_BASE}/storage/v1/object/public/graph-images/tools/leader-gamescore-${SEASON.replace('/', '-')}.json?v=${bust}`)).json();
    return (j.players || []).filter((p) => p.league === league && p.pos !== 'G' && p.gp > 0)
      .map((p) => ({ id: `${league}|${p.team}|${p.name}`, n: p.name, t: p.team, m: p.gp, ags: p.gs / p.gp, data: [] }));
  }
  async function trackerDb(file) {
    let html;
    try { html = await memberToolText(file); } catch { return publicGsDb(file); }
    const m = html.match(/const DB=(\[[\s\S]*?\]);\s*\n/);
    if (!m) throw new Error('DB saknas i ' + file);
    return JSON.parse(m[1]);
  }

  const canonicalTeam = (team) => {
    const key = String(team || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    if (key === 'if bjorkloven' || key === 'bjorkloven') return 'Björklöven';
    if (key.startsWith('visby')) return 'Visby/Roma HK';
    if (key.startsWith('ostersund')) return 'Östersunds IK';
    if (key === 'linkopings hc') return 'Linköping HC';
    if (key === 'if malmo redhawks') return 'Malmö Redhawks';
    if (key === 'djurgarden hockey') return 'Djurgårdens IF';
    if (key === 'lulea hf') return 'Luleå Hockey';
    return team;
  };

  // Game Score per match från samma tracker som Jämför spelare → samma snitt överallt.
  const toGs = (db) =>
    db
      .filter((p) => Number(p.m) > 0)
      .map((p) => {
        const matches = (p.data || [])
          .filter((d) => d.gs != null && !d.gap)
          .map((d) => ({ date: d.d, opponent: d.o, gs: Number(d.gs) }));
        return {
          id: p.id,
          player_name: p.n,
          team: canonicalTeam(p.t),
          games_played: matches.length || Number(p.m),
          gs: matches.length ? matches.reduce((s, x) => s + x.gs, 0) / matches.length : Number(p.ags) || 0,
          matches,
        };
      });

  // Slå ihop rader som blir dubbletter efter lagnamnsnormalisering (Visby/Roma, Östersund).
  const mergeZones = (rows) => {
    const m = new Map();
    for (const r0 of rows) {
      const r = { ...r0, team: canonicalTeam(r0.team) };
      const k = [r.league, r.team, r.player_name || '', r.zone, r.strength].join('|');
      const cur = m.get(k);
      if (!cur) { m.set(k, r); continue; }
      cur.shots = (Number(cur.shots) || 0) + (Number(r.shots) || 0);
      cur.goals = (Number(cur.goals) || 0) + (Number(r.goals) || 0);
      for (const f of ['attempts', 'attempts_against', 'shots_against', 'goals_against']) if (f in r) cur[f] = (Number(cur[f]) || 0) + (Number(r[f]) || 0);
    }
    return [...m.values()];
  };

  const withShootingPct = (rows) =>
    rows.map((r) => ({ ...r, shooting_pct: r.shots > 0 ? (r.goals / r.shots) * 100 : null }));

  function load(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }

  const nameKey = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z ]/g, '')
      .trim();

  // Officiell SHL- och HA-statistik (poäng per spelform + målvakternas SV%) via proxy.
  // Ligornas officiella siffror: senaste svar sparas i webbläsaren och visas direkt,
  // färska siffror hämtas i bakgrunden. Utan sparat svar väntar vi max 3 s.
  const OFF_KEY = 'eh-official-strength-v2';
  function completeOfficialLeague(data) {
    return Array.isArray(data?.players) && data.players.length > 0 && data.players.every((p) => {
      const assists = p.assists == null ? null : Number(p.assists);
      if (!Number.isInteger(assists) || assists < 0) return false;
      if (assists === 0 && p.a1 == null && p.a2 == null) return true;
      return p.a1 != null && p.a2 != null && Number.isInteger(Number(p.a1))
        && Number.isInteger(Number(p.a2)) && Number(p.a1) >= 0 && Number(p.a2) >= 0
        && Number(p.a1) + Number(p.a2) === assists;
    });
  }
  // Keep each league's entire last complete response, including coherent totals.
  function retainOfficial(previous, incoming) {
    const shl = completeOfficialLeague(incoming) ? incoming : completeOfficialLeague(previous) ? previous : null;
    const ha = completeOfficialLeague(incoming?.ha) ? incoming.ha : completeOfficialLeague(previous?.ha) ? previous.ha : null;
    return shl || ha ? { ...(shl || { players: [], goalies: [] }), ha: ha || { players: [], goalies: [] } } : null;
  }
  function cacheSeason(cached) {
    if (cached?.season) return cached.season;
    // Migrate existing v2 browser caches, which stored only a timestamp.
    const date = new Date(cached?.at);
    if (!Number.isFinite(date.getTime())) return null;
    const year = date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
    return year + '/' + String((year + 1) % 100).padStart(2, '0');
  }
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function retryData(request, accept) {
    // Bounded background recovery. Initial page waits remain capped below.
    for (const delay of [0, 15000, 60000, 180000]) {
      if (delay) await sleep(delay);
      try {
        const value = await request();
        if (accept(value)) return value;
      } catch {}
    }
    return null;
  }
  let storedOfficial = null;
  try {
    const c = JSON.parse(localStorage.getItem(OFF_KEY) || 'null');
    if (cacheSeason(c) === SEASON) storedOfficial = retainOfficial(null, c.j);
  } catch {}
  let latestOfficial = storedOfficial;
  const freshOfficial = retryData(async () => {
    const response = await fetch(`${URL_BASE}/functions/v1/official-strength-stats`, {
      headers: { apikey: KEY, Authorization: `Bearer ${authToken()}` },
      signal: AbortSignal.timeout(45000),
    });
    const incoming = response.ok ? await response.json() : null;
    if (incoming && !incoming.error) {
      latestOfficial = retainOfficial(latestOfficial, incoming);
      if (latestOfficial) try {
        localStorage.setItem(OFF_KEY, JSON.stringify({ at: Date.now(), season: SEASON, j: latestOfficial }));
      } catch {}
    }
    return incoming;
  }, (j) => j && !j.error && completeOfficialLeague(j) && completeOfficialLeague(j.ha))
    .then(() => latestOfficial);
  const officialPromise = storedOfficial
    ? Promise.resolve(storedOfficial)
    : Promise.race([freshOfficial, new Promise((resolve) => setTimeout(() => resolve(latestOfficial), 3000))]);
  // Fjolårets HA-statistik kommer från samma officiella statistik-API som årets.
  // Kör i bakgrunden så sidan aldrig väntar på ligasajten.
  const HA_HISTORY_KEY = 'eh-ha-history-2025-v1';
  let storedHaHistory = [];
  try {
    const cached = JSON.parse(localStorage.getItem(HA_HISTORY_KEY) || 'null');
    if (Array.isArray(cached?.players)) storedHaHistory = cached.players;
  } catch {}
  // Rå xG lämnar bara servern för medlemmar (get_skater_xg / get_ha_2025_workbook_xg).
  // Gratisbesökare får enbart det sidan visar för dem: xG/60-ledarkortet (topp 5 per liga).
  const rpcRows = (name, body = {}) => fetch(`${URL_BASE}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${authToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((r) => r.ok ? r.json() : []).then((rows) => Array.isArray(rows) ? rows : []).catch(() => []);
  // Tills serverfunktionen finns i databasen: läs xG direkt (slutar fungera först i steg 2,
  // som körs efter att funktionen finns).
  const skaterXg = async (season) => {
    try {
      const out = [];
      // Sidvis (PostgREST ger max 1000 rader per svar), stabil ordning på id.
      for (let from = 0; ; from += 1000) {
        const r = await fetch(`${URL_BASE}/rest/v1/rpc/get_skater_xg?order=id`, {
          method: 'POST',
          headers: { apikey: KEY, Authorization: `Bearer ${authToken()}`, 'Content-Type': 'application/json', Range: `${from}-${from + 999}` },
          body: JSON.stringify({ _season: season }),
        });
        if (r.status === 404) return await fetchAll('team_player_stats', 'id,xg,xgf,xga', '', season);
        if (!r.ok) return out;
        const rows = await r.json();
        if (!Array.isArray(rows)) return out;
        out.push(...rows);
        if (rows.length < 1000) return out;
      }
    } catch (e) { return []; }
  };
  // Samma spelare under två stavningar (samma player_id, t.ex. Wahlstrom/Wahlström): en rad med summerad säsong.
  const SUM_KEYS = ['games_played','goals','assists','points','shots','toi_total','pp_toi','pp_points','pk_toi','pk_points','plus_minus','toi_ev','corsi_for','corsi_against','gf_on_ice','ga_on_ice','pim','blocked_shots','sog_official','hits','faceoffs_won','faceoffs_lost','cf_all','ca_all','plus_on_ice','minus_on_ice','xg','xgf','xga'];
  const foldKey = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const mergeSamePlayer = (rows) => {
    const groups = new Map(); const out = [];
    for (const r of rows) {
      if (!r.player_id) { out.push(r); continue; }
      const k = r.league + '|' + foldKey(r.team) + '|' + r.player_id;
      (groups.get(k) || groups.set(k, []).get(k)).push(r);
    }
    const n = (v) => (v == null || v === '' ? null : Number(v));
    const share = (a, b) => (a != null && b != null && a + b > 0 ? a / (a + b) * 100 : null);
    for (const g of groups.values()) {
      if (g.length === 1) { out.push(g[0]); continue; }
      g.sort((a, b) => (Number(b.games_played) || 0) - (Number(a.games_played) || 0));
      const m = { ...g[0] };
      for (const key of SUM_KEYS) { const v = g.map((r) => n(r[key])).filter((x) => x != null); if (v.length) m[key] = v.reduce((a, b) => a + b, 0); }
      const shots = n(m.sog_official) ?? n(m.shots);
      if (shots) m.shooting_pct = (n(m.goals) || 0) / shots * 100;
      m.cf_pct = share(n(m.corsi_for), n(m.corsi_against)) ?? m.cf_pct;
      m.gf_pct = share(n(m.gf_on_ice), n(m.ga_on_ice)) ?? m.gf_pct;
      const w = g.filter((r) => n(r.oz_start_pct) != null && (n(r.toi_ev) || 0) > 0), t = w.reduce((a, r) => a + n(r.toi_ev), 0);
      if (t > 0) m.oz_start_pct = w.reduce((a, r) => a + n(r.oz_start_pct) * n(r.toi_ev), 0) / t;
      out.push(m);
    }
    return out;
  };
  const withXg = (rows, xgRows) => {
    const byId = new Map(xgRows.map((r) => [r.id, r]));
    return mergeSamePlayer(rows.map((p) => {
      const x = byId.get(p.id);
      return { ...p, xg: x?.xg ?? null, xgf: x?.xgf ?? null, xga: x?.xga ?? null };
    }));
  };
  // Kolumner utan rå xG/xGF/xGA (de är stängda för direkt läsning).
  const TPS_COLUMNS = 'id,league,season,team,player_name,player_id,position,jersey,games_played,goals,assists,points,shots,shooting_pct,cf_pct,gf_pct,oz_start_pct,toi_total,pp_toi,pp_points,pk_toi,pk_points,plus_minus,updated_at,toi_ev,corsi_for,corsi_against,gf_on_ice,ga_on_ice,pim,blocked_shots,sog_official,hits,faceoffs_won,faceoffs_lost,cf_all,ca_all,plus_on_ice,minus_on_ice';
  const haWorkbookPromise = Promise.all([
    fetch('ha-2025-26-skaters.json?v=2').then((r) => r.ok ? r.json() : []),
    rpcRows('get_ha_2025_workbook_xg'),
  ])
    .then(([data, xgRows]) => {
      if (!Array.isArray(data?.rows) || !Array.isArray(data?.columns)) return [];
      const xg = new Map(xgRows.map((r) => [[r.player_name, r.team, r.position, r.jersey].join('|'), r]));
      return data.rows.map((values) => {
        const row = Object.fromEntries(data.columns.map((key, i) => [key, values[i]]));
        const x = xg.get([row.player_name, row.team, row.position, row.jersey].join('|'));
        return { ...row, xg: x?.xg ?? null, xgf: x?.xgf ?? null, xga: x?.xga ?? null, xg60: x?.xg60 ?? null, xgf60: x?.xgf60 ?? null, xga60: x?.xga60 ?? null };
      });
    })
    .catch(() => []);
  const freshHaHistory = fetch(`${URL_BASE}/functions/v1/official-strength-stats?haSeason=2025`, {
    headers: { apikey: KEY, Authorization: `Bearer ${authToken()}` },
    signal: AbortSignal.timeout(15000),
  }).then((r) => r.ok ? r.json() : null).then((j) => {
    if (Array.isArray(j?.players) && j.players.length) {
      try { localStorage.setItem(HA_HISTORY_KEY, JSON.stringify(j)); } catch {}
      return j.players;
    }
    return null;
  }).catch(() => null);
  // Helsäsongssnapshot från Sportality-mål med verifierat 5v5 och PP på isen.
  // Hämta parallellt och låt aldrig en långsam lag-API-förfrågan blockera sidan.
  const FIVE_KEY = 'eh-five-on-five-assists-' + SEASON;
  const fiveUrl = URL_BASE + '/storage/v1/object/public/graph-images/tools/five-on-five-assists-' + SEASON.replace('/', '-') + '.json';
  let storedFive = null;
  try {
    const cached = JSON.parse(localStorage.getItem(FIVE_KEY) || 'null');
    if (cached?.season === SEASON && cached?.matches?.SHL > 0 && cached?.matches?.HA > 0) storedFive = cached;
  } catch {}
  const freshFive = retryData(async () => {
    const response = await fetch(fiveUrl + '?v=ha-eq-2-' + Math.floor(Date.now() / 600000), { signal: AbortSignal.timeout(10000) });
    return response.ok ? response.json() : null;
  }, (j) => j?.season === SEASON && Array.isArray(j.players) && j.players.length > 0
    && j.matches?.SHL > 0 && j.matches?.HA > 0).then((j) => {
      if (j) try { localStorage.setItem(FIVE_KEY, JSON.stringify(j)); } catch {}
      return j;
    });
  const fivePromise = storedFive
    ? Promise.resolve(storedFive)
    : Promise.race([freshFive, new Promise((resolve) => setTimeout(() => resolve(null), 2000))]);

  // HA follows the league's official equal-strength table in the existing
  // 5v5 points view. Never replace it with our narrower event reconstruction.
  function haOfficialStrength(player, official) {
    if (player.league !== 'HA') return {};
    const count = (v) => (typeof v === 'number' || typeof v === 'string') && String(v).trim() !== '' && Number.isInteger(Number(v)) && Number(v) >= 0 ? Number(v) : null;
    const eq = ['eq_goals', 'eq_assists', 'eq_points'].map((key) => count(official?.[key]));
    let [goals, assists, points] = eq;
    if (eq.every((v) => v === null)) {
      // Compatibility with the deployed proxy/cache before explicit EQ fields:
      // all three official strength buckets must be present and coherent.
      const total = ['goals', 'assists', 'points'].map((key) => count(official?.[key]));
      const pp = ['pp_goals', 'pp_assists', 'pp_points'].map((key) => count(official?.[key]));
      const pk = ['pk_goals', 'pk_assists', 'pk_points'].map((key) => count(official?.[key]));
      const valid = (values) => values.every((v) => v !== null) && values[0] + values[1] === values[2];
      if (valid(total) && valid(pp) && valid(pk)) {
        [goals, assists, points] = total.map((v, i) => v - pp[i] - pk[i]);
      }
    }
    if ([goals, assists, points].some((v) => v === null || v < 0) || goals + assists !== points) {
      goals = assists = points = null;
    }
    // Ordered credits come from official protocols and must agree with BOTH
    // strength totals and the current season's ordered totals. A late official
    // refresh preserves a matching split and invalidates a stale one.
    const split = player.ha_eq_split;
    const splitReady = split?.verified === true && count(split.goals) === goals &&
      count(split.assists) === assists && count(split.points) === points &&
      count(split.a1) !== null && count(split.a2) !== null && split.a1 + split.a2 === assists &&
      count(split.season_goals) === count(official?.goals) && count(official?.goals) !== null &&
      count(split.season_a1) === count(official?.a1) && count(official?.a1) !== null &&
      count(split.season_a2) === count(official?.a2) && count(official?.a2) !== null;
    return { ev_goals: goals, ev_assists: assists, ev_points: points,
      ev_a1: splitReady ? split.a1 : null, ev_a2: splitReady ? split.a2 : null };
  }

  function withFiveOnFive(rows, snapshot) {
    if (!snapshot?.players || snapshot.season !== SEASON) return rows;
    const byId = new Map(), byPlayerName = new Map();
    const haEq = snapshot.ha_equal_strength;
    const haEqByName = new Map();
    if (haEq?.season === SEASON && haEq.scope === 'official-equal-strength') {
      for (const row of haEq.players || []) {
        const key = nameKey(canonicalTeam(row.team)) + '|' + nameKey(row.name);
        // Ambiguous identities never supply an assist split.
        haEqByName.set(key, haEqByName.has(key) ? null : row);
      }
    }
    for (const row of snapshot.players) {
      const team = nameKey(canonicalTeam(row.team));
      if (row.league === 'SHL' && row.player_id) byId.set(row.league + '|' + team + '|' + row.player_id, row);
      const key = row.league + '|' + nameKey(row.name);
      if (!byPlayerName.has(key)) byPlayerName.set(key, []);
      byPlayerName.get(key).push(row);
    }
    return rows.map((p) => {
      const team = nameKey(canonicalTeam(p.team));
      let haStrength = {};
      if (p.league === 'HA') {
        const key = team + '|' + nameKey(p.player_name);
        const split = haEqByName.has(key) ? haEqByName.get(key) : p.ha_eq_split;
        const player = { ...p, ha_eq_split: split };
        haStrength = { ha_eq_split: split, ...haOfficialStrength(player, {
          eq_goals: p.ev_goals, eq_assists: p.ev_assists, eq_points: p.ev_points,
          goals: p.goals, a1: p.a1, a2: p.a2,
        }) };
      }
      if (!snapshot.matches[p.league]) return { ...p, ...haStrength };
      let match = p.player_id ? byId.get(p.league + '|' + team + '|' + p.player_id) : null;
      if (!match) {
        const candidates = byPlayerName.get(p.league + '|' + nameKey(p.player_name)) || [];
        match = candidates.find((r) => nameKey(canonicalTeam(r.team)) === team) || null;
      }
      const known = (field) => match?.unverified_fields?.includes(field) ? null : Number(match?.[field]) || 0;
      const sumKnown = (...values) => values.some((v) => v === null) ? null : values.reduce((a, b) => a + b, 0);
      const goals = known('goals'), a1 = known('a1'), a2 = known('a2');
      const ppGoals = known('pp_goals'), ppA1 = known('pp_a1'), ppA2 = known('pp_a2');
      // shl.se blockerar Supabase, så SHL:s officiella A1/A2 kan saknas. Den publicerade
      // snapshoten är avstämd mot SHL:s säsongstotaler (hämtade från GitHub) – använd den då.
      const int = (v) => Number.isInteger(Number(v)) && v !== null && v !== '' ? Number(v) : null;
      const sTot = match && !match.unverified_fields?.length ? {
        g: int(match.total_goals) === null ? null : int(match.total_goals) + (int(match.shootout_goals) || 0),
        a1: int(match.total_a1), a2: int(match.total_a2) } : null;
      const shlSeason = p.league === 'SHL' && p.a1 == null && sTot && sTot.g !== null && sTot.a1 !== null && sTot.a2 !== null
        ? { goals: sTot.g, assists: sTot.a1 + sTot.a2, a1: sTot.a1, a2: sTot.a2, points: sTot.g + sTot.a1 + sTot.a2 } : {};
      return { ...p, ...shlSeason, ...haStrength, ...(p.league === 'HA' ? {} : { ev_goals: goals, ev_a1: a1, ev_a2: a2,
        ev_assists: sumKnown(a1, a2), ev_points: sumKnown(goals, a1, a2) }),
        ...(snapshot.includes_pp ? { pp_goals: ppGoals, pp_a1: ppA1, pp_a2: ppA2,
          pp_assists: sumKnown(ppA1, ppA2), pp_points: sumKnown(ppGoals, ppA1, ppA2) } : {}) };
    });
  }

  // Officiella tekningar (SHL/HA): totalt plus offensiv och defensiv zon.
  const FO_FIELDS = ['fo', 'fo_won', 'fo_pct', 'ofo', 'ofo_won', 'ofo_pct', 'dfo', 'dfo_won', 'dfo_pct'];
  const faceoffs = (o, p = {}) => Object.fromEntries(FO_FIELDS.map((k) => [k, o?.[k] ?? p[k] ?? null]));
  const offKey = (team, name) => `${nameKey(canonicalTeam(team || ''))}|${nameKey(name || '')}`;
  // Matcha på namn inom ligan; lagnamnet avgör vid namnkrockar (lagnamn skiljer sig ofta i stavning).
  const teamLoose = (t) => nameKey(canonicalTeam(t || '')).replace(/[^a-z]/g, '');
  const byName = (rows) => {
    const m = new Map();
    for (const o of rows || []) {
      const k = nameKey(o.name);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(o);
    }
    return (team, name) => {
      const list = m.get(nameKey(name));
      if (!list) return null;
      if (list.length === 1) return list[0];
      const t = teamLoose(team);
      return list.find((o) => { const ot = teamLoose(o.team); return ot === t || ot.includes(t) || t.includes(ot); }) || null;
    };
  };

  const mergePrevious = (rows, officialHa, workbookHa = []) => {
    const merged = new Map(rows.map((p) => [`${p.league}|${offKey(p.team, p.player_name)}`, { ...p, team: canonicalTeam(p.team) }]));
    for (const source of officialHa || []) {
      const p = { ...source, team: canonicalTeam(source.team) };
      const key = `HA|${offKey(p.team, p.player_name)}`;
      const existing = merged.get(key);
      if (!existing) { merged.set(key, { ...p, sog_official: p.shots ?? null }); continue; }
      const filled = { ...existing };
      // HA's official box score owns season totals; keep xG/Corsi from the archived export.
      for (const field of ['games_played', 'goals', 'assists', 'points', 'toi_total']) {
        if (p[field] != null) filled[field] = p[field];
      }
      if (p.shots != null) filled.sog_official = p.shots;
      for (const [field, value] of Object.entries(p)) if (filled[field] == null && value != null) filled[field] = value;
      merged.set(key, filled);
    }
    const result = [...merged.values()];
    const group = (p) => /^D|^B|BACK/i.test(String(p.position || '')) ? 'D' : p.position ? 'F' : null;
    for (const source of workbookHa) {
      const p = { ...source, team: canonicalTeam(source.team) };
      const key = offKey(p.team, p.player_name);
      const candidates = result.filter((q) => q.league === 'HA' && offKey(q.team, q.player_name) === key);
      const existing = candidates.find((q) => group(q) === group(p)) ||
        (candidates.length === 1 && !group(candidates[0]) ? candidates[0] : null);
      if (!existing) { result.push(p); continue; }
      const index = result.indexOf(existing);
      if (existing.toi_ev != null) {
        // Keep archived 5v5 metrics separate from the export's all-situations totals.
        result[index] = { ...existing,
          corsi_for: existing.corsi_for ?? p.corsi_for,
          corsi_against: existing.corsi_against ?? p.corsi_against,
          cf_pct: existing.cf_pct ?? p.cf_pct };
        if (existing.xg == null || existing.xgf == null || existing.xga == null) result.push(p);
      } else {
        result[index] = { ...existing, ...p, player_id: existing.player_id ?? p.player_id };
      }
    }
    return result;
  };
  let previousAttempts = new Map();
  const withPreviousAttempts = (rows) => rows.map((p) => {
    const zoneAttempts = previousAttempts.get(`${p.league}|${offKey(p.team, p.player_name)}`);
    const officialSog = p.sog_official == null ? null : Number(p.sog_official);
    const rawShots = p.shots == null ? null : Number(p.shots);
    const sog = officialSog ?? (p.sog == null ? null : Number(p.sog)) ?? rawShots;
    // Archived "shots" may contain attempts. Prefer the recorded zone total when available.
    const attempts = zoneAttempts ?? p.attempts ??
      (officialSog != null && rawShots != null && rawShots > sog ? rawShots : null);
    const goals = p.goals == null ? null : Number(p.goals);
    return {
      ...p,
      sog,
      shots: sog,
      attempts,
      shooting_pct: sog > 0 && goals != null ? goals / sog * 100 : null,
    };
  });

  // Starta målvaktsanropen direkt, parallellt med spelardatan.
  const rpc = (name) => fetch(`${URL_BASE}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${authToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ _season: SEASON }),
  });
  window.__ehRpc = rpc;
  const goalieZonePromise = rpc('get_goalie_zone_stats_v5_json').catch((e) => ({ ok: false, status: String(e) }));
  const goalieZone5Promise = rpc('get_goalie_zone_stats_v5_5v5_json').catch(() => null);
  // GSAx per zon: bara medlemmar får rader (tom lista annars).
  const goalieZoneXgPromise = rpc('get_goalie_zone_xg_v5').catch(() => null);
  const goalieStrengthPromise = rpc('get_goalie_strength_stats').catch((e) => ({ ok: false, status: String(e) }));

  // Om något går fel: visa sidan ändå efter en stund.
  setTimeout(() => document.documentElement.classList.add('eh-tabs-ready'), 12000);
  // Hämta appens skript parallellt med datan (de körs ändå i ordning när datan är klar).
  for (const f of ['data.js?v=21', 'gamescore.js', 'goalies.js', 'zones-v5.js?v=3', 'goalie-view.js?v=35', 'real-app.js?v=73', 'formations.js?v=8', 'tabs.js?v=18']) {
    const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = f; document.head.appendChild(l);
  }
  // Laddningsruta medan första hämtningen pågår.
  function showLoading() {
    const el = document.createElement('div');
    el.id = 'ehLoading';
    el.setAttribute('role', 'status');
    el.textContent = window.__ehLang?.() === 'en' ? 'Loading player and shot stats…' : 'Laddar spelar- och skottstatistik…';
    el.style.cssText = 'position:fixed;left:50%;top:96px;transform:translateX(-50%);z-index:50;background:#121720;border:1px solid #3b3321;color:#d4b66e;padding:10px 16px;border-radius:6px;font:600 13px Inter,Arial,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)';
    document.body.appendChild(el);
    return () => el.remove();
  }

  async function boot() {
    const hideLoading = showLoading();
    // Föregående säsongs skottförsök laddas i bakgrunden, utan att fördröja aktuell statistik.
    const previousZonesPromise = fetchAll('player_zone_stats', 'league,team,player_name,attempts', '&strength=eq.all', PREVIOUS_SEASON).catch(() => []);
    try {
      const [tps, pz, tz, box, shl, ha, previousTps, workbookHa, matches] = await Promise.all([
        Promise.all([fetchAll('team_player_stats', TPS_COLUMNS, '&player_name=not.ilike.noname*'), skaterXg(SEASON)]).then(([rows, xg]) => withXg(rows, xg)),
        // Gratis får bara mål per zon (RPC); hela tabellen kräver medlemskap.
        fetchAll('player_zone_stats_v5', '*').catch(() => []).then(async (rows) => rows.length ? rows : (await (await rpc('get_player_zone_goals_v5')).json()).map((r) => ({ ...r, shots: 0, attempts: 0 }))).catch(() => []),
        fetchAll('team_zone_stats_v5', '*').catch(() => []), // låst för gratisbesökare
        fetchAll('ha_box_scores', 'player_name,team,goals,assists,ppg,sog,shots_wide').catch(() => []),
        // GameScore per spelare från den lilla topplistefilen (samma snitt) – inte hela Formtrend-filen på flera MB.
        publicGsDb('shl_spelartracker.html').catch(() => []),
        publicGsDb('ha_spelartracker.html').catch(() => []),
        Promise.all([fetchAll('team_player_stats', TPS_COLUMNS, '&player_name=not.ilike.noname*', PREVIOUS_SEASON), skaterXg(PREVIOUS_SEASON)]).then(([rows, xg]) => withXg(rows, xg)).catch(() => []),
        haWorkbookPromise,
        fetchAll('team_matches', 'id,league,match_id,home_team,away_team,home_score,away_score,status', '&status=eq.finished').catch(() => []),
      ]);
      const [official, five] = await Promise.all([officialPromise, fivePromise]);
      if (!tps.length) throw new Error('Tom spelardata');
      // Skottförsök per spelare = summan av alla registrerade skottförsök (Hudl: mål, räddningar,
      // missar, täckta) i alla zoner, inklusive skott bortom blålinjen. Samma underlag som zonkartan.
      const attTotals = new Map();
      const freeZones = pz.length && pz.every((r) => !(Number(r.attempts) > 0));
      const totalsSrc = freeZones ? await rpc('get_player_shot_totals_v5').then((r) => r.json()).catch(() => []) : pz;
      for (const r of totalsSrc) {
        const k = `${r.league}|${offKey(r.team, r.player_name)}|${r.strength}`;
        const a = attTotals.get(k) || { att: 0, sog: 0, goals: 0 };
        a.att += Number(r.attempts) || 0; a.sog += Number(r.shots) || 0; a.goals += Number(r.goals) || 0;
        attTotals.set(k, a);
      }

      // HA: powerplaymål summeras från matchprotokollen (kolumnen PPG).
      const haPpg = new Map();
      for (const r of box) {
        const k = `${nameKey(r.team)}|${nameKey(r.player_name)}`;
        haPpg.set(k, (haPpg.get(k) || 0) + (Number(r.ppg) || 0));
      }

      // SOG = officiellt. Försök och 5v5-siffror = registrerade skottförsök (samma som zonerna).
      const withShots = (raw, out) => {
        const base = `${raw.league}|${offKey(raw.team, raw.player_name)}`;
        const all = attTotals.get(`${base}|all`), ev = attTotals.get(`${base}|5v5`);
        const sog = raw.sog_official ?? out.sog ?? out.shots ?? null;
        const shootingPct = sog > 0 && out.goals != null ? Number(out.goals) / Number(sog) * 100 : null;
        return { ...out, sog, shots: sog, shooting_pct: shootingPct,
          attempts: all ? all.att : null,
          recorded_sog: all ? all.sog : null,
          ev_attempts: ev ? ev.att : all ? 0 : null,
          ev_sog_recorded: ev ? ev.sog : all ? 0 : null,
          ev_goals_recorded: ev ? ev.goals : all ? 0 : null };
      };
      const offPlayers = new Map((official?.players || []).map((o) => [offKey(o.team, o.name), o]));
      const haOff = byName(official?.ha?.players);
      window.HOCKEY_DATA = {
        season: SEASON,
        previousSeason: PREVIOUS_SEASON,
        previous_team_player_stats: withPreviousAttempts(mergePrevious(previousTps, storedHaHistory, workbookHa)),
        previousLoading: !workbookHa.length && !storedHaHistory.length,
        team_player_stats: withFiveOnFive(tps.map((p) => withShots(p, (() => {
          if (p.league === 'SHL' || p.league === 'HA') {
            const o = p.league === 'SHL' ? offPlayers.get(offKey(p.team, p.player_name)) : haOff(p.team, p.player_name);
            if (o) {
              const ppG = o.pp_goals ?? 0, ppA = o.pp_assists ?? 0, shG = o.pk_goals ?? 0, shA = o.pk_assists ?? 0;
              return {
                ...p,
                team: canonicalTeam(p.team),
                games_played: o.gp ?? p.games_played,
                goals: o.goals, assists: o.assists, a1: o.a1 ?? (o.assists === 0 ? 0 : null), a2: o.a2 ?? (o.assists === 0 ? 0 : null), points: o.points,
                // Officiell S% och SOG från ligans sajt; reserv: egna skott, aldrig över 100 %.
                shots: o.shots ?? p.shots,
                missed_shots: o.missed_shots ?? null,
                shooting_pct: o.sh_pct != null ? o.sh_pct
                  : o.shots > 0 ? (o.goals / o.shots) * 100
                  : p.shots > 0 ? Math.min(100, (o.goals / p.shots) * 100) : p.shooting_pct,
                pp_goals: ppG, pp_assists: ppA, pp_points: o.pp_points ?? ppG + ppA,
                pp_toi: o.pp_toi ?? p.pp_toi ?? null, pk_toi: o.pk_toi ?? p.pk_toi ?? null,
                pk_goals: shG, pk_assists: shA, pk_points: o.pk_points ?? shG + shA,
                ...faceoffs(o, p),
                ev_goals: Math.max(o.goals - ppG - shG, 0),
                ev_assists: Math.max(o.assists - ppA - shA, 0),
                ev_points: Math.max(o.points - (o.pp_points ?? ppG + ppA) - (o.pk_points ?? shG + shA), 0),
                ...haOfficialStrength(p, o),
              };
            }
          }
          const pts = p.points ?? null;
          const goals = p.goals ?? null;
          const assists = p.assists ?? null;
          const pp = p.pp_points ?? 0;
          const pk = p.pk_points ?? 0;
          // SHL: pp_points kommer från matchprotokollets PPG = powerplaymål.
          // HA: pp_points är powerplaypoäng, och målen finns i ha_box_scores.
          let ppGoals = null;
          if (p.league === 'HA') {
            const k = `${nameKey(p.team)}|${nameKey(p.player_name)}`;
            ppGoals = haPpg.has(k) ? haPpg.get(k) : null;
          } else if (goals != null) {
            ppGoals = Math.min(goals, pp);
          }
          if (ppGoals != null && goals != null) ppGoals = Math.min(ppGoals, goals);
          const ppAssists =
            p.league === 'HA' && ppGoals != null ? Math.max(pp - ppGoals, 0) : 0;
          return {
            ...p,
            team: canonicalTeam(p.team),
            shooting_pct: p.shots > 0 && p.goals != null ? Math.min(100, (p.goals / p.shots) * 100) : p.shooting_pct,
            ev_points: pts == null ? null : Math.max(pts - pp - pk, 0),
            pp_goals: ppGoals,
            ev_goals: ppGoals == null || goals == null ? null : Math.max(goals - ppGoals, 0),
            pp_assists: assists == null ? null : Math.min(ppAssists, assists),
            ev_assists: assists == null ? null : Math.max(assists - ppAssists, 0),
          };
        })())), five),
        player_zone_stats: withShootingPct(mergeZones(pz)),
        team_zone_stats: withShootingPct(mergeZones(tz)),
        official_team_totals: window.EH_TEAM_TOTALS.build(matches),
        shot_points: [],
        player_media: [],
        fetchedAt: new Date().toISOString(),
      };

      // Den officiella proxyn kan svara efter den korta initiala väntan.
      // Fyll då på PP/PK-istid utan att kräva en manuell omladdning.
      freshOfficial.then((latest) => {
        if (!latest || !window.HOCKEY_DATA) return;
        const shlTimes = new Map((latest.players || []).map((o) => [offKey(o.team, o.name), o]));
        const haTimes = byName(latest.ha?.players);
        let changed = false;
        window.HOCKEY_DATA.team_player_stats = window.HOCKEY_DATA.team_player_stats.map((p) => {
          const o = p.league === 'SHL' ? shlTimes.get(offKey(p.team, p.player_name))
            : p.league === 'HA' ? haTimes(p.team, p.player_name) : null;
          if (!o) return p;
          const pp = Number(o.pp_toi) > 0 ? Number(o.pp_toi) : p.pp_toi;
          const pk = Number(o.pk_toi) > 0 ? Number(o.pk_toi) : p.pk_toi;
          const sog = o.shots ?? p.sog ?? p.shots;
          const goals = o.goals ?? p.goals;
          const updated = { ...p, pp_toi: pp, pk_toi: pk,
            sog, shots: sog, shooting_pct: sog > 0 && goals != null ? Number(goals) / Number(sog) * 100 : null,
            games_played: o.gp ?? p.games_played, goals: o.goals ?? p.goals,
            assists: o.assists ?? p.assists, points: o.points ?? p.points,
            a1: o.a1 ?? (o.assists === 0 ? 0 : p.a1 ?? null),
            a2: o.a2 ?? (o.assists === 0 ? 0 : p.a2 ?? null),
            ...faceoffs(o, p),
            ...haOfficialStrength(p, o) };
          if ([...FO_FIELDS, 'pp_toi', 'pk_toi', 'games_played', 'goals', 'assists', 'points', 'a1', 'a2', 'sog', 'shots', 'shooting_pct', 'ev_goals', 'ev_assists', 'ev_points', 'ev_a1', 'ev_a2'].every((key) => updated[key] === p[key])) return p;
          changed = true;
          return updated;
        });
        if (changed) window.dispatchEvent(new Event('eh-official-stats-ready'));
      });
      // Ersätt cache/snapshot så snart nattens färska 5v5-data har hämtats.
      freshFive.then((latest) => {
        // HA EQ refreshes independently of the strict snapshot timestamp.
        // Always apply this single fresh response, including to old caches.
        if (!latest || !window.HOCKEY_DATA) return;
        window.HOCKEY_DATA.team_player_stats = withFiveOnFive(window.HOCKEY_DATA.team_player_stats, latest);
        window.dispatchEvent(new Event('eh-official-stats-ready'));
      });
      window.GAMESCORE_DATA = { fetchedAt: new Date().toISOString(), leagues: { SHL: toGs(shl), HA: toGs(ha) } };
      previousZonesPromise.then((rows) => {
        const totals = new Map();
        for (const r of rows) {
          const key = `${r.league}|${offKey(r.team, r.player_name)}`;
          totals.set(key, (totals.get(key) || 0) + (Number(r.attempts) || 0));
        }
        previousAttempts = totals;
        window.HOCKEY_DATA.previous_team_player_stats = withPreviousAttempts(window.HOCKEY_DATA.previous_team_player_stats);
        window.__ehRefreshAnalysisCard?.();
      });
      freshHaHistory.then((rows) => {
        if (rows?.length) window.HOCKEY_DATA.previous_team_player_stats = withPreviousAttempts(mergePrevious(previousTps, rows, workbookHa));
        window.HOCKEY_DATA.previousLoading = false;
        window.__ehRefreshAnalysisCard?.();
      });
    } catch (err) {
      console.warn('Spelarstats: live-data misslyckades, använder snapshot', err);
      await load('data.js?v=21');
      await load('gamescore.js');
    }
    try {
      const res = await goalieZonePromise;
      if (!res.ok) throw new Error('goalies ' + res.status);
      const raw = await res.json();
      const strengthRes = await goalieStrengthPromise;
      if (!strengthRes.ok) throw new Error('goalie strengths ' + strengthRes.status);
      const strengthRaw = await strengthRes.json();
      // Slå ihop namnvarianter (Kallgren/Källgren) per lag; föredra namnet med å/ä/ö.
      const pretty = new Map();
      for (const r of raw) {
        const k = `${r.league}|${nameKey(canonicalTeam(r.team))}|${nameKey(r.goalie_name)}`;
        const cur = pretty.get(k);
        if (!cur || /[^\x00-\x7f]/.test(r.goalie_name)) pretty.set(k, r.goalie_name);
      }
      const rowsMap = new Map(), goalies = new Map();
      for (const r of raw) {
        const team = canonicalTeam(r.team);
        const key = `${r.league}|${nameKey(team)}|${nameKey(r.goalie_name)}`;
        const g = goalies.get(key) || { key, id: key, name: pretty.get(key), team, league: r.league, games: 0, shots: 0, saves: 0, goals: 0 };
        if (r.zone === '__roster__') { g.games += Number(r.games) || 0; goalies.set(key, g); continue; }
        const shots = Number(r.shots) || 0, goals = Number(r.goals) || 0;
        g.shots += shots; g.goals += goals; g.saves += shots - goals; goalies.set(key, g);
        const rk = key + '|' + r.zone;
        const row = rowsMap.get(rk) || { goalie_key: key, player_id: key, player_name: pretty.get(key), team, league: r.league, season: SEASON, zone: r.zone, shots: 0, saves: 0, goals: 0 };
        row.shots += shots; row.goals += goals; row.saves += shots - goals; rowsMap.set(rk, row);
      }
      // 5v5 per zon och xGA per zon (GSAx = xGA − insläppta mål från samma skott).
      const zoneKey = (r) => `${r.league}|${nameKey(canonicalTeam(r.team))}|${nameKey(r.goalie_name)}`;
      const rows5 = new Map();
      try {
        const res5 = await goalieZone5Promise;
        if (res5?.ok) for (const r of await res5.json()) {
          if (r.zone === '__roster__') continue;
          const key = zoneKey(r), rk = key + '|' + r.zone, shots = Number(r.shots) || 0, goals = Number(r.goals) || 0;
          const row = rows5.get(rk) || { goalie_key: key, player_id: key, player_name: pretty.get(key) || r.goalie_name, team: canonicalTeam(r.team), league: r.league, season: SEASON, zone: r.zone, shots: 0, saves: 0, goals: 0 };
          row.shots += shots; row.goals += goals; row.saves += shots - goals; rows5.set(rk, row);
        }
      } catch (e) { console.warn('Spelarstats: 5v5 per zon saknas', e); }
      let hasXg = false;
      try {
        const resX = await goalieZoneXgPromise;
        if (resX?.ok) for (const r of await resX.json()) {
          const rk = zoneKey(r) + '|' + r.zone, target = r.strength === '5v5' ? rows5.get(rk) : rowsMap.get(rk);
          if (!target) continue;
          target.xga = (target.xga || 0) + (Number(r.xga) || 0);
          target.xg_ga = (target.xg_ga || 0) + (Number(r.ga) || 0);
          target.xg_shots = (target.xg_shots || 0) + (Number(r.shots) || 0);
          hasXg = true;
        }
      } catch (e) { console.warn('Spelarstats: GSAx per zon saknas', e); }
      window.__goalieRows5 = [...rows5.values()];
      window.__goalieHasXg = hasXg;
      for (const r of strengthRaw) {
        const team = canonicalTeam(r.team);
        const key = `${r.league}|${nameKey(team)}|${nameKey(r.goalie_name)}`;
        const g = goalies.get(key) || { key, id: key, name: r.goalie_name, team, league: r.league, games: Number(r.games) || 0, shots: 0, saves: 0, goals: 0 };
        g.games = Number(r.games) || g.games;
        g.shots = Number(r.shots) || 0;
        g.goals = Number(r.goals) || 0;
        g.saves = g.shots - g.goals;
        g.shots_5v5 = Number(r.shots_5v5) || 0;
        g.goals_5v5 = Number(r.goals_5v5) || 0;
        g.shots_pp = Number(r.shots_pp) || 0;
        g.goals_pp = Number(r.goals_pp) || 0;
        goalies.set(key, g);
      }
      const offG = (await officialPromise)?.goalies || [];
      if (offG.length) {
        const offMap = new Map(offG.map((o) => [`SHL|${offKey(o.team, o.name)}`, o]));
        for (const [key, g] of goalies) {
          if (g.league !== 'SHL') continue;
          const o = offMap.get(key);
          if (!o || !(o.gpi > 0)) { goalies.delete(key); continue; }
          g.games = o.gpi;
          if (o.saves != null && o.goals != null) { g.goals = o.goals; g.saves = o.saves; g.shots = o.saves + o.goals; }
          g.shots_pp = o.pp_shots ?? 0; g.goals_pp = o.pp_goals ?? 0;
          g.shots_5v5 = o.es_shots ?? 0; g.goals_5v5 = o.es_goals ?? 0;
          offMap.delete(key);
        }
        for (const [key, o] of offMap) {
          if (!(o.gpi > 0) || o.saves == null) continue;
          goalies.set(key, { key, id: key, name: o.name, team: canonicalTeam(o.team), league: 'SHL', games: o.gpi,
            shots: o.saves + o.goals, saves: o.saves, goals: o.goals,
            shots_pp: o.pp_shots ?? 0, goals_pp: o.pp_goals ?? 0, shots_5v5: o.es_shots ?? 0, goals_5v5: o.es_goals ?? 0 });
        }
      }
      const haG = (await officialPromise)?.ha?.goalies || [];
      if (haG.length) {
        const find = byName(haG), used = new Set();
        for (const [key, g] of goalies) {
          if (g.league !== 'HA') continue;
          const o = find(g.team, g.name);
          if (!o || !(o.gpi > 0) || o.saves == null || o.goals == null) { goalies.delete(key); continue; }
          used.add(o);
          // Totalen från hockeyallsvenskan.se; PP/5v5 behåller våra skottdata.
          g.games = o.gpi; g.goals = o.goals; g.saves = o.saves; g.shots = o.saves + o.goals;
        }
        for (const o of haG) {
          if (used.has(o) || !(o.gpi > 0) || o.saves == null || o.goals == null) continue;
          const team = canonicalTeam(o.team);
          const key = `HA|${nameKey(team)}|${nameKey(o.name)}`;
          goalies.set(key, { key, id: key, name: o.name, team, league: 'HA', games: o.gpi,
            shots: o.saves + o.goals, saves: o.saves, goals: o.goals });
        }
      }
      if (!goalies.size) throw new Error('Inga målvakter');
      const cov = { matches: 0, available: 0, from: '', through: '', outsideZones: 0, emptyNet: 0 };
      window.GOALIE_DATA = { fetchedAt: new Date().toISOString(), season: SEASON, rows: [...rowsMap.values()], rows5: window.__goalieRows5 || [], hasXg: !!window.__goalieHasXg, goalies: [...goalies.values()], coverage: { SHL: cov, HA: cov } };
    } catch (err) {
      console.warn('Spelarstats: målvaktsdata live misslyckades, använder snapshot', err);
      await load('goalies.js');
    }
    await load('zones-v5.js?v=3');
    await load('goalie-view.js?v=35');
    await load('real-app.js?v=73');
    await load('formations.js?v=8');
    await load('tabs.js?v=18');
    document.documentElement.classList.add('eh-tabs-ready');
    hideLoading();
  }

  boot().catch(() => document.getElementById('ehLoading')?.remove());
})();







