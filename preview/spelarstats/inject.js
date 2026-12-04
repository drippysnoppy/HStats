// Förhandsvisning av Spelarstats-grenen på riktig data (laddas i webbläsaren på expectedhockey.se). Inte en del av sajten.
(async () => {
  const RAW = 'https://raw.githubusercontent.com/drippysnoppy/HStats/' + (window.__ehSha || 'main') + '/preview/spelarstats/';
  const SITE = 'https://expectedhockey.se/spelarstats-app/';
  const nc = '?nc=' + Date.now();
  const txt = async (u) => (await fetch(u + nc)).text();
  const [html0, live0, app0, zones, tabs, css, gv, real] = await Promise.all([
    txt(SITE + 'index.html'), txt(SITE + 'live-data.js'), txt(SITE + 'real-app.js'),
    txt(RAW + 'zones-v5.js'), txt(RAW + 'tabs.js'), txt(RAW + 'tabs.css'), txt(RAW + 'goalie-view.js'), txt(RAW + 'real-app.js'),
  ]);
  const blob = (c) => URL.createObjectURL(new Blob([c], { type: 'text/javascript' }));
  const live = live0.replace("rpc('get_goalie_zone_stats')", "rpc('get_goalie_zone_stats_v5')")
    .replace("fetchAll('player_zone_stats', '*')", "fetchAll('player_zone_stats_v5', '*')")
    .replace("fetchAll('team_zone_stats', '*')", "fetchAll('team_zone_stats_v5', '*')")
    .replace("await load('formations.js?v=6');", "await load('formations.js?v=6');await load('" + blob(tabs) + "');");
  window.__map = { 'real-app.js': blob(real), 'goalie-view.js': blob(gv), 'zones-v5.js': blob(zones) };
  const liveUrl = blob(live);
  const idx = await txt(RAW + 'index.html');
  let html = idx.replace('<head>', '<head><base href="' + SITE + '">').replace('</head>', '<style>' + css + '</style></head>')
    .replace(/<script src="live-data\.js[^"]*"><\/script>/, '<script>(function(){const ap=document.body.appendChild.bind(document.body);document.body.appendChild=function(n){if(n.tagName==="SCRIPT"&&n.src){for(const k in window.__map){if(n.src.includes(k)){n.src=window.__map[k]}}}return ap(n)};const z=document.createElement("script");z.src=window.__map["zones-v5.js"];z.onload=()=>{const s=document.createElement("script");s.src="' + liveUrl + '";ap(s)};ap(z)})()</script>');
  document.open(); document.write(html); document.close();
  setTimeout(() => { window.postMessage({ type: 'eh-access', level: 'premium', admin: true }, location.origin); document.documentElement.classList.add('eh-admin'); }, 600);
})();
