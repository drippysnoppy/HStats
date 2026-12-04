'use strict';
const $=s=>document.querySelector(s),D=window.HOCKEY_DATA;const initialLeague=new URLSearchParams(location.search).get('league')==='HA'?'HA':'SHL';const st={league:initialLeague,strength:'all',pointmode:'tot',projection52:false,ppmode:'tot',points5v5:false,metric:'goals',teammetric:'pct',teamagainstmetric:'goals',teamstrength:'all',teamagainststrength:'all',teamrate:'total',teamagainstrate:'total',teamdisplay:'value',teamagainstdisplay:'value',chart:(new URLSearchParams(location.search).get('chart')||'flow'),scatterpos:'all',scatterMin:100,goaliesort:'sv',sort:'points',dir:-1,lockedOrder:null,trendPlayers:[],analysisSeason:'current',zoneSeason:'current'};const locale=()=>window.__ehLang?.()==='en'?'en-US':'sv-SE';const f=(v,d=0)=>v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString(locale(),{minimumFractionDigits:d,maximumFractionDigits:d});const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const date=s=>s?new Date(s).toLocaleDateString(locale()):window.__ehLang?.()==='en'?'missing':'saknas';
const logoFiles={'Visby/Roma HK':'Visby_Roma_HC','Visby Roma HK':'Visby_Roma_HC','Östersund IK':'Ostersunds_IK','IF Bjorkloven':'Bjorkloven','AIK':'AIK','Almtuna IS':'Almtuna_IS','BIK Karlskoga':'BIK_Karlskoga','Björklöven':'Bjorkloven','IF Björklöven':'Bjorkloven','Brynäs IF':'Brynas_IF','Djurgårdens IF':'Djurgardens_IF','Djurgården Hockey':'Djurgardens_IF','Färjestad BK':'Farjestad_BK','Frölunda HC':'Frolunda_HC','HV71':'HV71','IK Oskarshamn':'IK_Oskarshamn','Kalmar HC':'Kalmar_HC','Leksands IF':'Leksands_IF','Linköping HC':'Linkoping_HC','Luleå Hockey':'Lulea_Hockey','Malmö Redhawks':'Malmo_Redhawks','MoDo Hockey':'MoDo_Hockey','Mora IK':'Mora_IK','Nybro Vikings':'Nybro_Vikings','Örebro Hockey':'Orebro_Hockey','Östersunds IK':'Ostersunds_IK','Rögle BK':'Rogle_BK','Skellefteå AIK':'Skelleftea_AIK','Södertälje SK':'Sodertalje_SK','Timrå IK':'Timra_IK','Troja-Ljungby':'IF_Troja-Ljungby','IF Troja-Ljungby':'IF_Troja-Ljungby','Västerås IK':'Vasteras_IK','Växjö Lakers':'Vaxjo_Lakers','Vimmerby Hockey':'Vimmerby_Hockey'};
const colors={'Färjestad BK':'#43846b','Frölunda HC':'#ce4647','Skellefteå AIK':'#b8860b','Luleå Hockey':'#c9473d','Brynäs IF':'#c29a50','Rögle BK':'#518d6a','Malmö Redhawks':'#c84042','Timrå IK':'#c74344','Örebro Hockey':'#c94b4f','HV71':'#527eb5','Växjö Lakers':'#cc8440','Linköping HC':'#597bb1','Djurgårdens IF':'#6d89b6','MoDo Hockey':'#c94847','AIK':'#b8860b','Södertälje SK':'#b89a4b','BIK Karlskoga':'#6196bf','IK Oskarshamn':'#608bb1'};const color=t=>colors[t]||'#718ea8',logo=t=>logoFiles[t]?'logos/'+logoFiles[t]+'.png':null;
let players=[],zs=[],tz=[];function canonicalPlayers(rows){const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),map=new Map();for(const p of rows){const key=`${clean(p.league)}|${clean(p.team)}|${p.player_id||clean(p.player_name)}`,old=map.get(key);if(!old||(+p.games_played||0)>(+old.games_played||0)||(+p.games_played||0)===(+old.games_played||0)&&String(p.updated_at||'')>String(old.updated_at||''))map.set(key,p)}return [...map.values()]}
function selectLeague(){const requestedTeam=new URLSearchParams(location.search).get('team');st.scatterteam=requestedTeam||'all';$('#scatterTeam').innerHTML='<option value="all">Alla lag i diagrammet</option>'+[...new Set(D.team_player_stats.filter(p=>p.league===st.league).map(p=>p.team))].sort().map(t=>'<option>'+esc(t)+'</option>').join('');if(requestedTeam&&[...$('#scatterTeam').options].some(o=>o.value===requestedTeam))$('#scatterTeam').value=requestedTeam;else st.scatterteam='all';goalieOptions();players=canonicalPlayers(D.team_player_stats.filter(p=>p.league===st.league));zs=D.player_zone_stats.filter(p=>p.league===st.league);tz=D.team_zone_stats.filter(p=>p.league===st.league);const goalieTeams=(window.GOALIE_DATA?.goalies||[]).filter(g=>g.league===st.league).map(g=>g.team);for(let id of ['team','rinkteam','againstRinkTeam','zoneteam']){$('#'+id).innerHTML='<option value="all">Alla lag'+(id==='rinkteam'?' · zonledare':id==='againstRinkTeam'?' · flest emot':'')+'</option>'+[...new Set([...players,...tz.filter(r=>r.team!=='__league__'),...gsRows()].map(p=>p.team).concat(goalieTeams))].sort().map(t=>`<option>${esc(t)}</option>`).join('');}}
// Zoner v5: samma banor och samma indelning som databasen (zones-v5.js, testad i src/test/zones-v5.test.ts).
const Z=window.ZONES_V5.ZONES.map(([id,sv,en,path,x,y])=>[id,sv,path,x,y]);
const findPlayer=r=>players.find(p=>p.player_id&&r.player_id&&p.player_id===r.player_id&&p.team===r.team)||players.find(p=>p.player_name===r.player_name&&p.team===r.team);
function badge(p){let url=logo(p.team);return url?`<img class="team-logo" src="${url}" alt="${esc(p.team)}" loading="lazy">`:`<span class="badge" style="--team:${color(p.team)}">${p.jersey??'—'}</span>`;}
function toiFor(p){return (st.strength==='all'&&st.points5v5||st.strength==='shots'&&st.shot5v5)?p.toi_ev:st.strength==='pp'?p.pp_toi:p.toi_total}
function fmtToi(m){if(m==null||!isFinite(m))return '—';let t=Math.round(m*60);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function shotRaw(p,k){let ev=st.shot5v5,sog=ev?p.ev_sog_recorded:p.sog,goals=ev?p.ev_goals_recorded:p.goals;if(k==='sh_pct')return sog>0&&goals!=null?goals/sog*100:null;if(ev)return k==='sog'?sog??null:k==='goals'?goals??null:k==='attempts'?p.ev_attempts??null:null;return p[k]??null}
function shot60(p,k){let v=shotRaw(p,k);if(k==='sh_pct')return v;return v!=null&&toiFor(p)>=50?v/toiFor(p)*60:null}
function shotPosition(p){return /D|^B/.test(p.position||'')?'B':p.position&&!/^G/.test(p.position)?'F':null}
function shotPctl(p,k){let v=shot60(p,k),position=shotPosition(p);if(v==null||!position)return null;let pool=players.filter(x=>shotPosition(x)===position&&x.games_played>0&&shot60(x,k)!=null),below=pool.filter(x=>shot60(x,k)<v).length;return pool.length>1?below/(pool.length-1)*100:100}
function pointRaw(p,k){if(st.strength==='pp')return p['pp_'+k]??null;if(st.points5v5)return p['ev_'+k]??null;return p[k]??null}
function pointRate(p,k){const v=pointRaw(p,k),toi=toiFor(p),minimum=st.strength==='pp'?10:st.points5v5?30:50;return v!=null&&toi>=minimum?v/toi*60:null}
function pointPctl(p,k){const value=pointRate(p,k),position=shotPosition(p);if(value==null||!position)return null;const pool=players.filter(x=>shotPosition(x)===position&&x.games_played>0&&pointRate(x,k)!=null);const below=pool.filter(x=>pointRate(x,k)<value).length;return pool.length>1?below/(pool.length-1)*100:100}
function projected52(value,playerGames,teamGames){
 if(value==null||playerGames==null||teamGames==null)return null;
 const v=Number(value),gp=Number(playerGames),tg=Number(teamGames);
 if(!Number.isFinite(v)||!Number.isInteger(gp)||gp<=0||!Number.isInteger(tg)||tg<0)return null;
 return Math.floor(v*(gp+Math.max(0,52-tg))/gp);
}
function projectedPoint(p,k){return projected52(pointRaw(p,k),p.games_played,window.EH_TEAM_TOTALS?.games(D.official_team_totals,st.league,p.team)??null)}
function metric(p,k){if(k==='toi')return p.games_played>0&&toiFor(p)!=null?toiFor(p)/p.games_played:null;if(st.strength==='shots'&&['attempts','sog','goals','sh_pct'].includes(k))return st.shotmode==='p60'?shot60(p,k):st.shotmode==='pct'?shotPctl(p,k):shotRaw(p,k);if(st.strength==='all'||st.strength==='pp'){const mode=st.strength==='pp'?st.ppmode:st.pointmode;if(['goals','assists','points','a1','a2'].includes(k))return mode==='p60'?pointRate(p,k):mode==='pct'?pointPctl(p,k):st.projection52&&st.strength==='all'?projectedPoint(p,k):pointRaw(p,k)}return p[k]??null}
function gsRows(){return (window.GAMESCORE_DATA?.leagues[st.league]||[]).map(p=>{let key=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();let matches=players.filter(x=>key(x.player_name)===key(p.player_name)&&key(x.team)===key(p.team));let match=matches.length===1?matches[0]:null;return {...p,position:match?.position||null,jersey:match?.jersey??null,gs_total:p.matches.reduce((s,m)=>s+m.gs,0)};});}
function cards(){let defs=[['Poäng','points','POÄNG'],['Mål','goals','MÅL'],['GameScore / match','gs','GameScore'],['xG / 60 · 5v5','xg60','xG/60']];$('#leaders').innerHTML=defs.map(([title,k,unit])=>{let rows=k==='gs'?gsRows():players,value=p=>k==='xg60'&&p.toi_ev>0?p.xg/p.toi_ev*60:p[k];let p=rows.filter(p=>p.games_played>(['gs','xg60'].includes(k)?2:0)&&value(p)!=null&&(k!=='xg60'||p.toi_ev/p.games_played>=8)).sort((a,b)=>value(b)-value(a)||a.player_name.localeCompare(b.player_name))[0];if(!p)return `<article class="card"><div class="cardlabel">${title}</div><div class="cardvalue">—</div><div class="small">Underlag saknas</div></article>`;return `<article class="card"><div class="cardlabel">${title}</div><div class="cardvalue">${f(value(p),['xg60','gs'].includes(k)?2:0)}<small>${unit}</small></div>${logo(p.team)?`<img class="cardlogo" src="${logo(p.team)}" alt="">`:''}<div class="cardname">${esc(p.player_name)}</div><div class="cardteam">${esc(p.team)} · ${p.games_played} ${p.games_played===1?'match':'matcher'}${k==='gs'?' · minst 3 matcher':k==='xg60'?' · minst 3 matcher, 8 min/match 5v5':''}</div></article>`}).join('');}
function table(){let ev=st.strength==='5v5',pp=st.strength==='pp',isGs=st.strength==='gs',isGoalie=$('#position').value==='G',query=$('#search').value.trim().toLowerCase();$('#thead').closest('table').classList.toggle('goalie-leader-table',isGoalie);if(isGoalie){let source=(window.GOALIE_DATA?.goalies||[]).filter(g=>g.league===st.league),rows=source.filter(g=>g.games>0&&($('#team').value==='all'||g.team===$('#team').value)&&g.name.toLowerCase().includes(query));const strengthPct=(g,kind)=>{const shots=Number(g['shots_'+kind]),goals=Number(g['goals_'+kind]);return shots>0?(shots-goals)/shots*100:null};const goalieValue=(g,k)=>k==='sv_pct'?savePct(g):k==='pp_sv'?strengthPct(g,'pp'):k==='ev_sv'?strengthPct(g,'5v5'):null;const goalieSort=['sv_pct','pp_sv','ev_sv'].includes(st.sort)?st.sort:'sv_pct';rows.sort((a,b)=>{const va=goalieValue(a,goalieSort),vb=goalieValue(b,goalieSort);if(va==null&&vb!=null)return 1;if(vb==null&&va!=null)return -1;return st.dir*((va??0)-(vb??0))||b.shots-a.shots||a.name.localeCompare(b.name,'sv')});const cols=[['MÅLVAKT','player_name','Målvakt'],['SV%','sv_pct','Total räddningsprocent i alla spelformer'],['PP SV%','pp_sv','Räddningsprocent när motståndarlaget spelar powerplay'],['5V5 SV%','ev_sv','Räddningsprocent vid spel fem mot fem']];$('#thead').innerHTML='<tr><th>#</th>'+cols.map(([label,k,title])=>`<th><button data-sort="${k}" title="${esc(title)}" aria-label="${esc(title)}" ${k==='player_name'?'disabled':''}>${label}${goalieSort===k?(st.dir===-1?' ↓':' ↑'):''}</button></th>`).join('')+'</tr>';$('#tbody').innerHTML=rows.map((g,i)=>`<tr><td class="rank">${String(i+1).padStart(2,'0')}</td><td class="player">${badge({team:g.team})}<span><b>${esc(g.name)}</b><small>${esc(g.team)} · Målvakt</small></span></td><td class="score">${savePct(g)==null?'—':f(savePct(g),1)+'%'}</td><td>${strengthPct(g,'pp')==null?'—':f(strengthPct(g,'pp'),1)+'%'}</td><td>${strengthPct(g,'5v5')==null?'—':f(strengthPct(g,'5v5'),1)+'%'}</td></tr>`).join('')||'<tr><td colspan="5" class="empty">Inga målvakter matchar filtren.</td></tr>';$('#tablecount').textContent=source.length+' målvakter';$('#leaguepill').textContent=st.league;$('#foottext').textContent=`${rows.length} målvakter · alla spelformer`;$('#strengthnote').innerHTML='';return}let source=isGs?gsRows():players;let rows=source.filter(p=>p.games_played>0&&($('#team').value==='all'||p.team===$('#team').value)&&($('#position').value==='all'||($('#position').value==='B'?/D|^B/.test(p.position||''):p.position&&!/D|^B|^G/.test(p.position)))&&p.player_name.toLowerCase().includes(query));
if(st.lockedOrder){const order=new Map(st.lockedOrder.map((key,i)=>[key,i]));rows.sort((a,b)=>(order.get(a.team+'|'+a.player_name)??Infinity)-(order.get(b.team+'|'+b.player_name)??Infinity)||a.player_name.localeCompare(b.player_name,'sv'))}else rows.sort((a,b)=>{let va=metric(a,st.sort),vb=metric(b,st.sort);if(va==null&&vb!=null)return 1;if(vb==null&&va!=null)return -1;return st.dir*((va??0)-(vb??0))||(metric(b,'goals')??0)-(metric(a,'goals')??0)||a.player_name.localeCompare(b.player_name)});
const evSplitsReady=st.points5v5&&(st.league==='HA'||players.some(p=>p.ev_a1!=null&&p.ev_a2!=null)),ppSplitsReady=pp&&players.some(p=>p.pp_a1!=null&&p.pp_a2!=null),isShots=st.strength==='shots',mode=isShots?(st.shotmode||'tot'):pp?(st.ppmode||'tot'):(st.pointmode||'tot'),sfx=mode==='p60'?'/60':mode==='pct'?' %':st.projection52&&st.strength==='all'?' · 52':'',strengthLabel=pp?'PP ':st.points5v5?'5v5 ':'';
// Game Score per match som egen kolumn i Totalt (samma värde som Game Score-vyn).
const showGs=st.strength==='all'&&!st.points5v5;if(showGs){const gm=new Map(gsRows().map(g=>[g.team+'|'+g.player_name,g.gs]));for(const p of rows)p.gs_m=gm.get(p.team+'|'+p.player_name)??null}
const cols=isGs?[['SPELARE','player_name'],['MATCHER','games_played'],['GS TOTALT','gs_total'],['GS/M','gs']]:isShots?[['SPELARE','player_name'],['MATCHER','games_played'],['ISTID/M','toi'],['FÖRSÖK'+sfx,'attempts'],['SOG'+sfx,'sog'],['MÅL'+sfx,'goals'],[mode==='pct'?'S% RANK':'S%','sh_pct']]:[['SPELARE','player_name'],['MATCHER','games_played'],[strengthLabel+'ISTID/M','toi'],[strengthLabel+'MÅL'+sfx,'goals'],...((pp&&!ppSplitsReady||st.points5v5&&!evSplitsReady)?[[strengthLabel+'ASSIST'+sfx,'assists']]:[['A1'+sfx,'a1'],['A2'+sfx,'a2']]),[strengthLabel+'POÄNG'+sfx,'points'],...(showGs?[['GAMESCORE','gs_m']]:[])];
const shown=(p,k)=>{let v=metric(p,k);if(v==null)return '<span title="Uppgift saknas i underlaget">—</span>';if(mode==='pct'&&k!=='sh_pct')return f(v,0)+'%';if(k==='sh_pct')return f(v,1)+'%';if(k==='gs_m')return f(v,2);return f(v,mode==='p60'?2:0)};
$('#thead').innerHTML='<tr><th>#</th>'+cols.map(([label,k])=>`<th><button data-sort="${k}" ${k==='player_name'?'disabled':''}>${label}${st.sort===k?(st.dir===-1?' ↓':' ↑'):''}</button></th>`).join('')+'</tr>';
$('#tbody').innerHTML=rows.map((p,i)=>`<tr class="zp-row" data-pname="${esc(p.player_name)}" data-pteam="${esc(p.team)}" title="Visa spelarens skottzoner"><td class="rank">${String(i+1).padStart(2,'0')}</td><td class="player">${badge(p)}<span><b>${esc(p.player_name)}</b><small>${esc(p.team)}${p.jersey!=null?' · #'+esc(p.jersey):''} · ${esc(p.position||'position saknas')}</small></span></td><td>${f(p.games_played)}</td>${isGs?`<td>${f(p.gs_total,2)}</td><td class="score">${f(p.gs,2)}</td>`:`<td>${fmtToi(metric(p,'toi'))}</td>${cols.slice(3).map(([_,key])=>`<td class="${key==='points'||(isShots&&key==='sh_pct')?'score':key==='gs_m'?'gscol':''}">${shown(p,key)}</td>`).join('')}`}</tr>`).join('')||`<tr><td colspan="${cols.length+1}" class="empty">Inga spelare matchar filtren.</td></tr>`;
$('#tablecount').textContent=source.length+' spelare';$('#leaguepill').textContent=st.league;$('#foottext').textContent=`${rows.length} spelare · klicka på en spelare för att se hens skottzoner`;
const projectionToggle=pp?'':`<label class="projection-toggle" title="${analysisText('Nuvarande poäng + poäng per spelad match × lagets matcher kvar till 52.','Current points + points per game × team games remaining to 52.')}"><input type="checkbox" data-projection52 ${st.projection52?'checked':''} ${D.official_team_totals?.length?'':'disabled'}><span>${analysisText('Prognos · 52 omgångar','Projected · 52 games')}</span></label>`;
const buttons=(attr,active)=>[['tot','TOTALT'],['p60','PER 60'],['pct','PERCENTIL']].map(([v,l])=>`<button data-${attr}="${v}" class="${active===v?'active':''}">${l}</button>`).join('');
$('#strengthnote').innerHTML=isGs?'':isShots?`<div class="shotbar"><div class="seg" id="shotmode">${buttons('shotmode',mode)}<button data-shotstrength="5v5" aria-pressed="${!!st.shot5v5}" class="${st.shot5v5?'active':''}">5v5</button></div><span class="small" data-eh-i18n-own>${analysisText(st.shot5v5?'5v5 · Försök, SOG och mål från registrerade skott (Hudl).':'Alla spelformer · Försök = alla skottförsök från Hudl. SOG = officiellt.','Shot attempts from Hudl; SOG = official.')}</span></div>`:`<div class="shotbar"><div class="seg">${buttons(pp?'ppmode':'pointmode',mode)}${pp?'':`<button data-points5v5="5v5" aria-pressed="${!!st.points5v5}" class="${st.points5v5?'active':''}">5v5</button>`}</div>${projectionToggle}<span class="small" data-eh-i18n-own>${pp?(ppSplitsReady?'PP: A1 och A2 från verifierade powerplaymål i matchhändelserna.':'PP: A1/A2 laddas från matchhändelserna; total assist visas tills underlaget finns.'):st.points5v5?(st.league==='HA'?analysisText('5v5-vyn följer HA:s officiella statistik i lika styrka. A1/A2 hämtas från officiella matchprotokoll och stäms av mot ligans tabell. — = uppdelningen inväntar verifiering.','The 5v5 view follows HA’s official equal-strength statistics. A1/A2 come from official game protocols and are checked against league totals. — = split awaiting verification.'):evSplitsReady?'5v5: A1 och A2 från verifierade fem-mot-fem-mål i matchhändelserna.':'5v5: A1/A2 laddas från matchhändelserna; total assist visas tills underlaget finns.'):'A1 = första assist · A2 = andra assist.'}${st.projection52&&!pp?analysisText(' · Prognos med spelarens nuvarande snitt och lagets matcher kvar till 52.',' · Projected using the player’s current rate and the team’s games remaining to 52.'):''}${mode==='p60'?' · Per 60 min med minst '+(pp?'10':st.points5v5?'30':'50')+' min istid.':mode==='pct'?' · Percentil per 60 inom position.':''}</span></div>`;
}
function base(){return '<defs><linearGradient id="iceDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#16202c"/><stop offset="55%" stop-color="#111a25"/><stop offset="100%" stop-color="#0d151f"/></linearGradient></defs><path class="rink-board" d="M120 25H480Q548 25 575 120V530H25V120Q52 25 120 25Z"/><text class="rink-end-label" x="300" y="44" text-anchor="middle">OFFENSIV ZON</text>';}
function lines(){const cy=220,r=105;const fo=[145,455].map(cx=>`<circle class="faceoff-circle" cx="${cx}" cy="${cy}" r="${r}"/><path class="faceoff-hash" d="M${cx-r} ${cy-25}H${cx-r-14}M${cx-r} ${cy+25}H${cx-r-14}M${cx+r} ${cy-25}H${cx+r+14}M${cx+r} ${cy+25}H${cx+r+14}"/><path class="faceoff-hash" d="M${cx-24} ${cy-18}H${cx-9}M${cx-24} ${cy-18}V${cy-28}M${cx+24} ${cy-18}H${cx+9}M${cx+24} ${cy-18}V${cy-28}M${cx-24} ${cy+18}H${cx-9}M${cx-24} ${cy+18}V${cy+28}M${cx+24} ${cy+18}H${cx+9}M${cx+24} ${cy+18}V${cy+28}"/><circle class="faceoff-dot" cx="${cx}" cy="${cy}" r="5"/>`).join('');return `<g pointer-events="none" fill="none">${fo}<path class="goal-line" d="M45 70H555"/><path class="crease" d="M271 70Q272 104 300 104Q328 104 329 70Z"/><path class="goal-frame" d="M274 70V51H326V70"/><path class="blue-line" d="M25 527H575"/></g>`;}
function pct(r){return r&&r.shots>0&&r.goals>=0&&r.goals<=r.shots?r.goals/r.shots*100:null;}
function zvalue(r,metric){return metric==='pct'?pct(r):metric==='goals'?r.goals:metric==='shots'?r.shots:metric==='attempts'?(+r.attempts||0):null;}
function rankZones(rows,metric,min){const rate=pzP60()&&rows[0]?.player_name,zv=(r,m)=>rate?pzRate(r,m):zvalue(r,m);return rows.filter(r=>(metric==='attempts'?(+r.attempts||0)>0:metric==='goals'?(+r.goals||0)>0||pct(r)!=null:pct(r)!=null)&&(metric!=='pct'||r.shots>=min)&&(!rate||pzRate(r,metric)!=null)).sort((a,b)=>(zv(b,metric)??-1)-(zv(a,metric)??-1)||(metric==='pct'?b.shots-a.shots:b.shots-a.shots||b.goals-a.goals)||(pct(b)??0)-(pct(a)??0)||(a.player_name||a.team).localeCompare(b.player_name||b.team));}
function zoneVal(r){return r&&r.player_name&&pzP60()?pzRate(r):zvalue(r,st.metric);}
function zsTeam(){const t=$('#zoneteam')?.value||'all';return t==='all'?zs:zs.filter(z=>z.team===t);}
function zoneLabels({r,x,y,name,value,metricLabel,sub,avg,small,compact=false}){
 let url=r?logo(r.team):null,hasSub=Boolean(sub);
 if(compact){let avgY=y+(hasSub?45:32);return `<g class="zone-content compact"><circle class="logo-halo" cx="${x-26}" cy="${y-10}" r="18"/>${url?`<image class="zone-logo" href="${url}" x="${x-42}" y="${y-26}" width="32" height="32"/>`:''}<text class="zone-number${String(value).includes('%')?' zone-percent':''}" x="${x+23}" y="${y-2}" text-anchor="middle">${esc(value)}</text><text class="zone-name" x="${x}" y="${y+17}" text-anchor="middle">${esc(name)}</text>${hasSub?`<text class="zone-team" x="${x}" y="${y+31}" text-anchor="middle">${esc(sub)}</text>`:''}${avg?`<text class="zone-average" x="${x}" y="${avgY}" text-anchor="middle">${esc(avg)}</text>`:''}</g>`;}
 let avgY=y+(hasSub?63:48);return `<g class="zone-content"><circle class="logo-halo" cx="${x-30}" cy="${y-7}" r="24"/>${url?`<image class="zone-logo" href="${url}" x="${x-51}" y="${y-28}" width="42" height="42"/>`:''}<text class="zone-number${String(value).includes('%')?' zone-percent':''}" x="${x+27}" y="${y+4}" text-anchor="middle">${esc(value)}</text>${metricLabel?`<text class="zone-metric" x="${x+27}" y="${y+17}" text-anchor="middle">${esc(metricLabel)}</text>`:''}<text class="zone-name" x="${x}" y="${y+32}" text-anchor="middle">${esc(name)}</text>${hasSub?`<text class="zone-team" x="${x}" y="${y+48}" text-anchor="middle">${esc(sub)}</text>`:''}${avg?`<text class="zone-average" x="${x}" y="${avgY}" text-anchor="middle">${esc(avg)}</text>`:''}${small?`<circle class="sample-dot" cx="${x+56}" cy="${y-20}" r="3"><title>Litet underlag: färre än fem skott</title></circle>`:''}</g>`;
}
const zkey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function playerZoneStrength(){if(st.pzstrength)return st.pzstrength;return st.strength==='all'&&st.points5v5||st.strength==='shots'&&st.shot5v5?'5v5':'all'}
// Per 60 för spelarzonerna: värdet delat med spelarens istid i vald spelform (minst 50 min totalt, 30 min 5v5, 10 min PP).
function pzP60(){return st.pzrate==='p60'&&st.metric!=='pct'}
function pzToi(r){const p=findPlayer(r),s=playerZoneStrength(),toi=Number(s==='5v5'?p?.toi_ev:s==='pp'?p?.pp_toi:p?.toi_total);return toi>=(s==='pp'?10:s==='5v5'?30:50)?toi:null}
function pzRate(r,metric=st.metric){const v=zvalue(r,metric),t=pzToi(r);return v!=null&&t?v*60/t:null}
function playerZoneMetricLabel(){return (pzP60()?(x=>x+'/60'):(x=>x))(analysisText(st.metric==='goals'?'MÅL':st.metric==='shots'?'SOG':st.metric==='attempts'?'SKOTTFÖRSÖK':'SKOTT %',st.metric==='goals'?'GOALS':st.metric==='shots'?'SOG':st.metric==='attempts'?'SHOT ATTEMPTS':'SHOOTING %'))}
function playerZoneDetail(id){
 const strength=playerZoneStrength(),min=+$('#playermin').value;
 const zone=Z.find(z=>z[0]===id),rows=id?rankZones(zsTeam().filter(z=>z.zone===id&&z.strength===strength),st.metric,min):[];
 const clear=st.zp?`<button type="button" class="textbtn zp-clear" data-eh-i18n-own>← ${analysisText('Visa alla spelare','Show all players')}</button>`:'';
 $('#zonedetail').innerHTML=`<div class="zone-list-heading" data-eh-i18n-own>${zone?`<b>${esc(analysisText(zone[1],window.__ehT?.(zone[1])||zone[1]))} · ${playerZoneMetricLabel()}${strength==='5v5'?' · 5v5':''}</b>`:`<span class="zone-pick-hint">${analysisText('Klicka på en zon i rinken för att se spelarna där','Click a zone on the rink to see its players')}</span>`}${clear}</div>`+(zone?`<div class="zone-player-list" role="list" aria-label="${esc(zone[1])}" data-eh-i18n-own>${rows.map((r,i)=>`<div role="listitem" tabindex="0" data-pname="${esc(r.player_name)}" data-pteam="${esc(r.team)}" title="Visa ${esc(r.player_name)}s zoner" class="zone-pick ${st.zp&&zkey(r.player_name)===zkey(st.zp.name)&&zkey(r.team)===zkey(st.zp.team)?'is-selected':''}"><span class="zone-team-rank">${i+1}</span>${logo(r.team)?`<img src="${logo(r.team)}" alt="">`:''}<span class="zone-player-name">${esc(r.player_name)}<small>${esc(r.team)} · ${f(r.goals)} ${analysisText('mål','goals')}${document.documentElement.classList.contains('eh-locked')||!(+r.attempts>0||+r.shots>0)?'':` · ${f(r.shots)} SOG · ${f(r.attempts)} ${analysisText('skottförsök','attempts')}`}</small></span><strong>${f(zoneVal(r),st.metric==='pct'?1:pzP60()?2:0)}${st.metric==='pct'?'%':''}</strong></div>`).join('')||`<p>${analysisText('Inga spelare når valt minimikrav.','No players meet the selected minimum.')}</p>`}</div>`:'');
}
function wirePlayerZones(){
 $('#playerRink').querySelectorAll('[data-zone]').forEach(el=>{
  if(el.dataset.zone===st.playerzone){el.classList.add('selected');el.setAttribute('aria-pressed','true')}
  wire(el,()=>{st.playerzone=el.dataset.zone;playerZoneDetail(st.playerzone)})
 });
 playerZoneDetail(st.playerzone);
}
function playerZones(){
 let {name,team}=st.zp,strength=playerZoneStrength(),mine=zs.filter(z=>z.strength===strength&&zkey(z.player_name)===zkey(name)&&zkey(z.team)===zkey(team)),metricLabel=playerZoneMetricLabel();
 $('#playermin').disabled=st.metric!=='pct';
 drawRink('#playerRink',([id,zname,path,x,y])=>{let r=mine.find(z=>z.zone===id),labels=r&&((+r.attempts||0)>0||r.shots>0||(+r.goals||0)>0)?zoneLabels({r,x,y:y-8,name:name.split(' ').at(-1),value:f(zoneVal(r),st.metric==='pct'?1:pzP60()?2:0)+(st.metric==='pct'?'%':''),metricLabel,small:st.metric==='pct'&&r.shots<5}):`<text class="zone-empty-label" x="${x}" y="${y+15}" text-anchor="middle">—</text>`;return{path:`<path class="zone" role="button" tabindex="0" aria-label="${esc(zname)}" data-zone="${id}" d="${path}"/>`,labels}});
 $('#minshots').textContent=`${name} · ${team}${strength==='5v5'?' · 5v5':''}`;
 wirePlayerZones();
}
function drawRink(target,build){let drawings=Z.map((z,i)=>build(z,i));$(target).innerHTML=base()+drawings.map(d=>d.path).join('')+lines()+'<g pointer-events="none">'+drawings.map(d=>d.labels).join('')+'</g>';}
function zoneLeaders(){st.pzstrength??='all';st.pzrate??='total';$('#zones .strength-static').textContent=playerZoneStrength()==='5v5'?'5v5':playerZoneStrength()==='pp'?'POWERPLAY':analysisText('TOTALT · ALLA SPELFORMER','TOTAL · ALL SITUATIONS');{const b=document.querySelector('[data-group="pzrate"] [data-value="p60"]');if(b)b.disabled=st.metric==='pct'}renderZonePlayerStats();if(st.zp)return playerZones();let strength=playerZoneStrength(),min=+$('#playermin').value,metricLabel=playerZoneMetricLabel();$('#playermin').disabled=st.metric!=='pct';drawRink('#playerRink',([id,name,path,x,y])=>{let all=zsTeam().filter(z=>z.zone===id&&z.strength===strength),list=rankZones(all,st.metric,min),r=list[0],labels;if(r){labels=zoneLabels({r,x,y:y-8,name:r.player_name.split(' ').at(-1),value:f(zoneVal(r),st.metric==='pct'?1:pzP60()?2:0)+(st.metric==='pct'?'%':''),metricLabel,small:st.metric==='pct'&&r.shots<5});}else labels=`<text class="zone-empty-label" x="${x}" y="${y+15}" text-anchor="middle">${all.length?analysisText('Ingen når '+min+' skott','No one reaches '+min+' shots'):analysisText('Skott saknas','No shots')}</text>`;return{path:`<path class="zone" role="button" tabindex="0" aria-label="${esc(name)}" data-zone="${id}" d="${path}"/>`,labels};});$('#minshots').textContent=st.metric==='pct'?`Minst ${min} totala skott · <5 = litet underlag`:'Zonledare · totala siffror';wirePlayerZones();}
function wire(el,fn){const activate=()=>{if(el.classList.contains('zone')){el.parentElement.querySelectorAll('.zone').forEach(z=>{z.classList.remove('selected');z.setAttribute('aria-pressed','false')});el.classList.add('selected');el.setAttribute('aria-pressed','true')}fn()};el.onclick=activate;el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();activate()}}}
function teamZoneLabel(strength){return strength==='5v5'?'5V5':strength==='pp'?'POWERPLAY':'TOTALT · ALLA SPELFORMER'}
function teamZoneValue(row,metric,strength,rate,against=false){
  if(!row)return null;
  const raw=against?againstValue(row,metric):zvalue(row,metric);
  if(raw==null||!Number.isFinite(Number(raw)))return null;
  if(metric==='pct'||rate!=='p60')return Number(raw);
  return window.EH_TEAM_ZONE_RATE.value(raw,players,D.official_team_totals,st.league,row.team,strength,against);
}
function teamZoneRank(rows,metric,min,strength,rate,against=false){
  const shots=r=>Number(against?r.shots_against:r.shots)||0;
  return rows.filter(r=>(metric==='attempts'?(Number(against?r.attempts_against:r.attempts)||0)>0:shots(r)>0)&&(metric!=='pct'||shots(r)>=min)&&teamZoneValue(r,metric,strength,rate,against)!=null)
    .sort((a,b)=>teamZoneValue(b,metric,strength,rate,against)-teamZoneValue(a,metric,strength,rate,against)||shots(b)-shots(a)||a.team.localeCompare(b.team,'sv'));
}
// Competition ranks: equal unrounded values share a place (1, 1, 3).
function teamZoneStanding(rows,row,metric,strength,rate,against=false){
  if(!row||!rows.some(r=>r.team===row.team))return null;
  const value=teamZoneValue(row,metric,strength,rate,against);
  if(value==null)return null;
  return {place:1+rows.filter(r=>against?teamZoneValue(r,metric,strength,rate,true)<value:teamZoneValue(r,metric,strength,rate)>value).length,count:rows.length};
}
function teamZoneRankNote(against=false){
  return analysisText(
    'Rank 1 = '+(against?'lägst värde emot (bäst defensivt)':'högst värde för')+' i zonen. Samma värde ger delad placering. Endast lag med tillräckligt zonunderlag'+((against?st.teamagainstrate:st.teamrate)==='p60'?' och tillgänglig istid':'')+' jämförs.',
    'Rank 1 = '+(against?'the lowest value against (best defensively)':'the highest value for')+' in the zone. Equal values share a rank. Only teams with sufficient zone data'+((against?st.teamagainstrate:st.teamrate)==='p60'?' and available ice time':'')+' are compared.'
  );
}
function teamZoneLabels({r,rows,x,y,value,metricLabel,metric,strength,rate,against=false,avg=null,small=false}){
  const rankMode=(against?st.teamagainstdisplay:st.teamdisplay)==='rank';
  const standing=teamZoneStanding(rows,r,metric,strength,rate,against);
  const formatted=f(value,metric==='pct'||rate==='p60'?1:0)+(metric==='pct'?'%':'');
  const name=r.team.replace('Hockey','').replace('Vikings','').replace('Redhawks','').replace('Lakers','').trim();
  if(!rankMode)return zoneLabels({r,x,y,name,value:formatted,metricLabel,avg,small});
  const rankLabel=standing?analysisText('RANK · AV '+standing.count+' LAG','RANK · OF '+standing.count+' TEAMS'):analysisText('EJ RANKAD','UNRANKED');
  return '<g class="zone-rank-label">'+zoneLabels({r,x,y,name,value:standing?String(standing.place):'—',metricLabel:rankLabel,sub:formatted+' '+metricLabel,small})+'</g>';
}
function zoneRateNote(strength,rate,team,against=false){
  if(rate!=='p60')return '';
  const description=strength==='all'
    ?analysisText('60 minuter per färdigspelad match; övertid ingår inte i nämnaren.','60 minutes per completed game; overtime is excluded from the denominator.')
    :strength==='5v5'
    ?analysisText('Lagets 5v5-minuter = registrerad 5v5-istid för utespelare / 5.','Team 5v5 minutes = recorded skater 5v5 ice time / 5.')
    :against?analysisText('Motståndarens PP: lagets boxplay-minuter uppskattas som PK-istid för utespelare / 4.','Opponent PP: team penalty-kill minutes are estimated from skater PK ice time / 4.')
    :analysisText('Lagets PP-minuter = officiell PP-istid för utespelare / 5.','Team PP minutes = official skater power-play ice time / 5.');
  const names=team==='all'?[...new Set(tz.filter(r=>r.team!=='__league__').map(r=>r.team))]:[team];
  const available=names.filter(name=>window.EH_TEAM_ZONE_RATE.minutes(players,D.official_team_totals,st.league,name,strength,against)>0).length;
  return `${description} ${analysisText('Tillgänglig tid för','Time available for')} ${available}/${names.length} ${analysisText('lag.','teams.')}`;
}
function teamRink(){
  const strength=st.teamstrength,rate=st.teamrate,team=$('#rinkteam').value,min=+$('#teammin').value,metric=st.teammetric;
  const metricLabel=(metric==='goals'?'MÅL':metric==='shots'?'SOG':metric==='attempts'?'SKOTTFÖRSÖK':'SKOTT %')+(rate==='p60'&&metric!=='pct'?'/60':'');
  $('#teamStrengthLabel').textContent=teamZoneLabel(strength)+(rate==='p60'?' · PER 60':'')+' · '+(st.teamdisplay==='rank'?analysisText('Ligarank · 1 = högst värde för','League rank · 1 = highest value for'):analysisText('mål / skott från vald spelform','goals / shots in selected situation'));
  $('#teamRateNote').textContent=[zoneRateNote(strength,rate,team),st.teamdisplay==='rank'?teamZoneRankNote():''].filter(Boolean).join(' ');
  $('#teammin').disabled=metric!=='pct';
  drawRink('#teamRink',([id,name,path,x,y])=>{
    const all=tz.filter(r=>r.team!=='__league__'&&r.zone===id&&r.strength===strength);
    const rank=teamZoneRank(all,metric,min,strength,rate);
    const r=team==='all'?rank[0]:all.find(row=>row.team===team);
    const v0=teamZoneValue(r,metric,strength,rate);
    const v=r&&(metric!=='pct'||Number(r.shots)>=min)&&(metric!=='attempts'||Number(r.attempts)>0)?v0:null;
    const league=tz.find(row=>row.team==='__league__'&&row.zone===id&&row.strength===strength);
    const labels=v!=null?teamZoneLabels({r,rows:rank,x,y:y-8,value:v,metricLabel,metric,strength,rate,avg:metric==='pct'?`Ligan ${f(pct(league),1)} %`:null})
      :`<text class="zone-empty-label" x="${x}" y="${y+15}" text-anchor="middle">${rate==='p60'&&r?analysisText('Istid saknas','No ice time'):analysisText('Ingen registrerad data','No recorded data')}</text>`;
    return {path:`<path class="zone${v!=null?'':' zone-empty'}" role="button" tabindex="0" aria-label="${esc(name)}" data-teamzone="${id}" d="${path}"/>`,labels};
  });
  $('#teamRink').querySelectorAll('[data-teamzone]').forEach(el=>wire(el,()=>teamZoneDetail(el.dataset.teamzone)));
  if(st.teamzone)teamZoneDetail(st.teamzone);else if(team!=='all')teamZoneDetail(null);
}
function teamZoneDetail(id){
  st.teamzone=id;
  const strength=st.teamstrength,rate=st.teamrate,team=$('#rinkteam').value,min=+$('#teammin').value,metric=st.teammetric;
  const mode=team==='all'?'teams':!id?'players':(st.teamzonemode||'players');
  const zname=id?(Z.find(z=>z[0]===id)?.[1]||id):analysisText('Hela rinken','Whole rink'),label=teamZoneLabel(strength)+(rate==='p60'?' · PER 60':'');
  const tabs=team==='all'||!id?'':`<div class="seg zone-mode-tabs"><button type="button" data-tzmode="players" class="${mode==='players'?'active':''}">${analysisText('LAGETS SPELARE','TEAM PLAYERS')}</button><button type="button" data-tzmode="teams" class="${mode==='teams'?'active':''}">${analysisText('MOT ANDRA LAG','VS OTHER TEAMS')}</button></div>`;
  if(mode==='players'){
    const toiKey=strength==='5v5'?'toi_ev':strength==='pp'?'pp_toi':'toi_total';
    // Vilka i laget skjuter mest i zonen? Vid skott % rankas på skottförsök (procenten syns per rad).
    const pm=metric==='pct'?'attempts':metric,pmLabel=pm==='goals'?analysisText('mål','goals'):pm==='shots'?'SOG':analysisText('skottförsök','attempts');
    // Utan vald zon: spelarnas summa över hela rinken.
    let src=zs.filter(r=>(!id||r.zone===id)&&r.strength===strength&&r.team===team);
    if(!id){const m=new Map();for(const r of src){const k=zkey(r.player_name);const o=m.get(k)||{...r,goals:0,shots:0,attempts:0};o.goals+=+r.goals||0;o.shots+=+r.shots||0;o.attempts+=+r.attempts||0;m.set(k,o)}src=[...m.values()]}
    const rows=src.map(r=>{
      const raw=zvalue(r,pm),p=findPlayer(r),toi=Number(p?.[toiKey]);
      return {r,value:rate!=='p60'?raw:toi>=(strength==='pp'?5:30)&&raw!=null?raw*60/toi:null};
    }).filter(x=>x.value!=null&&x.value>0).sort((a,b)=>b.value-a.value||b.r.goals-a.r.goals);
    const max=Math.max(1,...rows.map(x=>x.value)),tot=rows.reduce((t,x)=>t+(+x.r.attempts||0),0),url=logo(team);
    $('#teamdetail').innerHTML=tabs+`<div class="tz-head">${url?`<img src="${url}" alt="">`:''}<div><b>${esc(team)} · ${esc(zname)}</b><small>${analysisText('Flest','Most')} ${pmLabel}${rate==='p60'?' per 60':''} · ${label}</small></div></div><div class="tz-players">${rows.map((x,i)=>{const r=x.r,sp=pct(r);return `<div class="tz-row"><span class="tz-rank">${i+1}</span><span class="tz-name"><b>${esc(r.player_name)}</b><small>${f(r.goals)} ${analysisText('mål','goals')} · ${f(r.shots)} SOG · ${f(+r.attempts||0)} ${analysisText('försök','att.')}${sp!=null?` · ${f(sp,1)} %`:''}</small><i style="width:${(x.value/max*100).toFixed(1)}%"></i></span><strong>${f(x.value,rate==='p60'?1:0)}</strong></div>`}).join('')||`<p>${analysisText('Inga skott från laget i zonen.','No shots from the team in this zone.')}</p>`}</div>${tot?`<div class="tz-foot">${analysisText('Laget totalt','Team total')}: ${f(tot)} ${id?analysisText('skottförsök i zonen','attempts in the zone'):analysisText('skottförsök','attempts')}</div>`:''}`;
  }else TEAMLIST(id,strength,min,metric,label,tabs,rate);
  $('#teamdetail').querySelectorAll('[data-tzmode]').forEach(b=>b.onclick=()=>{st.teamzonemode=b.dataset.tzmode;teamZoneDetail(id)});
}
function againstValue(r,metric){
  if(!r)return null;
  const shots=Number(r.shots_against)||0,goals=Number(r.goals_against)||0;
  if(metric==='pct')return shots>0&&goals<=shots?100*goals/shots:null;
  return metric==='goals'?goals:metric==='attempts'?Number(r.attempts_against)||0:shots;
}
function againstRows(id){return tz.filter(r=>r.team!=='__league__'&&r.zone===id&&r.strength===st.teamagainststrength)}
function againstRank(rows,metric,min){return teamZoneRank(rows,metric,min,st.teamagainststrength,st.teamagainstrate,true).sort((a,b)=>teamZoneValue(a,metric,st.teamagainststrength,st.teamagainstrate,true)-teamZoneValue(b,metric,st.teamagainststrength,st.teamagainstrate,true)||a.team.localeCompare(b.team,'sv'))}
function againstLabel(metric){return metric==='goals'?'MÅL EMOT':metric==='attempts'?'FÖRSÖK EMOT':metric==='shots'?'SOG EMOT':'SKOTT % EMOT'}
function teamAgainstRink(){
  const team=$('#againstRinkTeam').value,metric=st.teamagainstmetric,min=+$('#againstTeamMin').value,strength=st.teamagainststrength,rate=st.teamagainstrate;
  $('#againstTeamMin').disabled=metric!=='pct';
  $('#againstRinkTeam option[value="all"]').textContent=st.teamagainstdisplay==='rank'?analysisText('Alla lag · bäst defensivt','All teams · best defensively'):analysisText('Alla lag · flest emot','All teams · most allowed');
  $('#againstRateNote').textContent=[zoneRateNote(strength,rate,team,true),st.teamagainstdisplay==='rank'?teamZoneRankNote(true):''].filter(Boolean).join(' ');
  $('#againstRankLegend').textContent=st.teamagainstdisplay==='rank'?analysisText('Ligarank · 1 = lägst värde emot (bäst)','League rank · 1 = lowest value against (best)'):analysisText('Högst värde emot visas i varje zon','The highest value against is shown in each zone');
  drawRink('#teamAgainstRink',([id,name,path,x,y])=>{
    const all=againstRows(id),rank=againstRank(all,metric,min);
    const r=team==='all'?(st.teamagainstdisplay==='rank'?rank[0]:teamZoneRank(all,metric,min,strength,rate,true)[0]):all.find(row=>row.team===team);
    const v0=teamZoneValue(r,metric,strength,rate,true);
    const v=r&&(metric!=='pct'||Number(r.shots_against)>=min)&&(metric!=='attempts'||Number(r.attempts_against)>0)?v0:null;
    const labels=v!=null?teamZoneLabels({r,rows:rank,x,y:y-8,value:v,metricLabel:againstLabel(metric)+(rate==='p60'&&metric!=='pct'?'/60':''),metric,strength,rate,against:true,small:metric==='pct'&&Number(r.shots_against)<10})
      :`<text class="zone-empty-label" x="${x}" y="${y+15}" text-anchor="middle">${rate==='p60'&&r?analysisText('Istid saknas','No ice time'):analysisText('Ingen registrerad data','No recorded data')}</text>`;
    return {path:`<path class="zone${v!=null?'':' zone-empty'}" role="button" tabindex="0" aria-label="${esc(name)}" data-againstzone="${id}" d="${path}"/>`,labels};
  });
  $('#teamAgainstRink').querySelectorAll('[data-againstzone]').forEach(el=>wire(el,()=>teamAgainstDetail(el.dataset.againstzone)));
  const all=tz.filter(r=>r.team!=='__league__'&&r.strength===strength);
  const teams=[...new Set(all.map(r=>r.team))];
  const aggregate=teams.map(name=>({team:name,shots_against:all.filter(r=>r.team===name).reduce((v,r)=>v+(Number(r.shots_against)||0),0),goals_against:all.filter(r=>r.team===name).reduce((v,r)=>v+(Number(r.goals_against)||0),0),attempts_against:all.filter(r=>r.team===name).reduce((v,r)=>v+(Number(r.attempts_against)||0),0)}));
  const summaryRows=aggregate.map(r=>({...r,official_goals_against:window.EH_TEAM_TOTALS.find(D.official_team_totals,st.league,r.team)}));
  const officialMode=strength==='all'&&rate==='total'&&metric==='goals';
  const ordered=officialMode?summaryRows.filter(r=>r.official_goals_against!=null).sort((a,b)=>b.official_goals_against-a.official_goals_against):teamZoneRank(summaryRows,metric,min,strength,rate,true);
  const leader=team==='all'?ordered[0]:summaryRows.find(r=>r.team===team);
  const value=officialMode?leader?.official_goals_against:teamZoneValue(leader,metric,strength,rate,true);
  const other=leader&&all.find(r=>r.team===leader.team&&r.zone==='other');
  const suffix=metric==='pct'?'%':rate==='p60'?'/60':'';
  const official=leader&&strength==='all'?window.EH_TEAM_TOTALS.find(D.official_team_totals,st.league,leader.team):null;
  $('#againstSummary').innerHTML=leader?`<span class="eyebrow">${team==='all'?'MEST EMOT · HELA RINKEN':'VALT LAG · HELA RINKEN'} · ${teamZoneLabel(strength)}</span><div class="against-summary-main">${logo(leader.team)?`<img src="${esc(logo(leader.team))}" alt="">`:''}<strong>${esc(leader.team)}</strong><b>${f(value,metric==='pct'||rate==='p60'?1:0)}${suffix}</b></div><p>${againstLabel(metric)}${rate==='p60'&&metric!=='pct'?' / 60':''} · ${f(leader.goals_against)} spelmål / ${f(leader.shots_against)} SOG / ${f(leader.attempts_against)} försök emot.</p>${official!=null?`<p>${f(official)} insläppta mål totalt enligt officiell statistik.</p>`:''}${Number(other?.goals_against)>0?`<p class="coverage">Varav ${f(other.goals_against)} mål från mittzon, egen zon eller okänd skottposition.</p>`:''}`:'<p>Inga zondata emot finns ännu.</p>';
  if(st.againstzone)teamAgainstDetail(st.againstzone);
}
function teamAgainstDetail(id){
  st.againstzone=id;
  const metric=st.teamagainstmetric,min=+$('#againstTeamMin').value,strength=st.teamagainststrength,rate=st.teamagainstrate,all=againstRows(id),rank=againstRank(all,metric,min);
  const zname=Z.find(z=>z[0]===id)?.[1]||id;
  const league={shots_against:all.reduce((v,r)=>v+(Number(r.shots_against)||0),0),goals_against:all.reduce((v,r)=>v+(Number(r.goals_against)||0),0),attempts_against:all.reduce((v,r)=>v+(Number(r.attempts_against)||0),0)};
  const mean=league.shots_against?100*league.goals_against/league.shots_against:null;
  $('#againstDetail').innerHTML=`<b>${esc(zname)} · ${againstLabel(metric).toLowerCase()}${rate==='p60'&&metric!=='pct'?'/60':''} · ${teamZoneLabel(strength)}</b><p class="coverage">I ligan: ${f(league.goals_against)} mål, ${f(league.shots_against)} SOG och ${f(league.attempts_against)} försök emot. Skott % emot: ${f(mean,1)} %.</p><div class="zone-team-list">${rank.map((r,i)=>`<div><span class="zone-team-rank">${teamZoneStanding(rank,r,metric,strength,rate,true)?.place??'—'}</span>${logo(r.team)?`<img src="${esc(logo(r.team))}" alt="">`:''}<span>${esc(r.team)}<small>${f(r.goals_against)} mål / ${f(r.shots_against)} SOG / ${f(r.attempts_against)} försök</small></span><b>${f(teamZoneValue(r,metric,strength,rate,true),metric==='pct'||rate==='p60'?1:0)}${metric==='pct'?'%':rate==='p60'?'/60':''}</b></div>`).join('')||'<p>Inga lag med tillräckligt underlag i den här zonen.</p>'}</div>`;
}
function TEAMLIST(id,strength,min,metric,label,tabs,rate){
  const all=tz.filter(r=>r.team!=='__league__'&&r.zone===id&&r.strength===strength),rank=teamZoneRank(all,metric,min,strength,rate);
  const league=tz.find(r=>r.team==='__league__'&&r.zone===id&&r.strength===strength);
  const teamNames=[...new Set(tz.filter(r=>r.team!=='__league__'&&r.strength===strength).map(r=>r.team))].sort();
  const rest=teamNames.filter(t=>!rank.some(r=>r.team===t));
  $('#teamdetail').innerHTML=`${tabs}<b>${esc(Z.find(z=>z[0]===id)?.[1]||id)} · alla ${teamNames.length} lag · ${label}</b><p class="coverage">${metric==='pct'?`Ligasnitt ${f(pct(league),1)} %. Minst ${min} SOG för rankning. `:''}${rate==='p60'?'Per 60 enligt lagets istid; råa zonvärden visas under lagets namn.':''}</p><div class="zone-team-list">${rank.map((r,i)=>`<div><span class="zone-team-rank">${teamZoneStanding(rank,r,metric,strength,rate)?.place??'—'}</span>${logo(r.team)?`<img src="${esc(logo(r.team))}" alt="">`:''}<span>${esc(r.team)}<small>${f(r.goals)} mål / ${f(r.shots)} SOG / ${f(r.attempts)} försök</small></span><b>${f(teamZoneValue(r,metric,strength,rate),metric==='pct'||rate==='p60'?1:0)}${metric==='pct'?'%':rate==='p60'?'/60':''}</b></div>`).join('')}${rest.map(t=>`<div class="unqualified"><span>—</span><span>${esc(t)}<small>${rate==='p60'?'Istid eller zondata saknas':'Inget kvalificerat zonvärde'}</small></span></div>`).join('')}</div>`;
  $('#teamdetail').querySelectorAll('[data-tzmode]').forEach(b=>b.onclick=()=>{st.teamzonemode=b.dataset.tzmode;teamZoneDetail(id)});
}


const analysisText=(sv,en)=>window.__ehLang?.()==='en'?en:sv;
const analysisKey=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const analysisNumber=v=>v==null||v===''||!Number.isFinite(Number(v))||Number(v)<0?null:Number(v);
function analysisShare(p,field,forKey,againstKey){
 const given=analysisNumber(p[field]);if(given!=null&&given<=100)return given;
 const a=analysisNumber(p[forKey]),b=analysisNumber(p[againstKey]);
 return a!=null&&b!=null&&a+b>0?a/(a+b)*100:null;
}
const analysisXgf=p=>analysisShare(p,'xgf_pct','xgf','xga');
const analysisGoals=p=>analysisShare(p,'gf_pct','gf_on_ice','ga_on_ice');
const analysisGroup=p=>/^[LR]?D$|^D|^B|BACK|DEF/i.test(String(p.position||''))?'D':p.position&&!/^G|GOAL/i.test(String(p.position))?'F':null;
const analysisMinutes=p=>analysisNumber(p.stats_scope==='all'?p.toi_total:p.toi_ev);
const analysisRate=(p,key)=>{const value=analysisNumber(p[key]),toi=analysisMinutes(p);return value!=null&&toi>0?value/toi*60:null};
function analysisPercentile(p,key,seasonRows,minMinutes=30){
 const group=analysisGroup(p),value=analysisRate(p,key);if(!group||value==null||analysisMinutes(p)<minMinutes)return null;
 const peers=seasonRows.filter(q=>q.league===p.league&&q.stats_scope===p.stats_scope&&analysisGroup(q)===group&&analysisMinutes(q)>=minMinutes).map(q=>analysisRate(q,key)).filter(v=>v!=null);
 if(!peers.length)return null;
 const better=peers.filter(v=>key==='xga'?v>value:v<value).length,equal=peers.filter(v=>Math.abs(v-value)<1e-9).length;
 return Math.round((better+equal/2)/peers.length*100);
}
function previousAnalysisPlayer(p){
 const rows=(D.previous_team_player_stats||[]).filter(q=>q.league===p.league);
 const byId=rows.filter(q=>p.player_id&&q.player_id&&String(q.player_id)===String(p.player_id));
 const named=byId.some(q=>q.xgf!=null)?byId:rows.filter(q=>analysisKey(q.player_name)===analysisKey(p.player_name));
 const samePosition=named.filter(q=>analysisGroup(q)===analysisGroup(p));
 const matches=samePosition.length?samePosition:named.filter(q=>!q.position);
 return matches.sort((a,b)=>Number(b.team===p.team)-Number(a.team===p.team)||
  Number(b.stats_scope==='all')-Number(a.stats_scope==='all')||
  (analysisMinutes(b)||0)-(analysisMinutes(a)||0))[0]||null;
}
function analysisChartBounds(cfg,xv,yv){
 // Axes always fit the data: start just before the first player and end just after the last.
 const fit=(vals,pct)=>{
  let lo=Math.min(...vals),hi=Math.max(...vals);
  if(!isFinite(lo)||!isFinite(hi)){lo=0;hi=pct?100:1}
  if(pct&&cfg.percentQuadrants){lo=Math.min(lo,50);hi=Math.max(hi,50)}
  const pad=Math.max((hi-lo)*.06,Math.abs(hi)*.01,pct?1:.05);
  let a=lo-pad,b=hi+pad;
  if(lo>=0)a=Math.max(0,a);
  if(pct){a=Math.max(0,a);b=Math.min(100,b)}
  return [a,b];
 };
 const px=cfg.percentQuadrants||cfg.percentX,py=cfg.percentQuadrants||cfg.percentY;
 const [minX,maxX]=fit(xv,px),[minY,maxY]=fit(yv,py);
 return {minX,maxX,minY,maxY};
}
function analysisSog(p){return analysisNumber(p.sog??p.sog_official??p.shots)}
function analysisShotPct(p){const sog=analysisSog(p),goals=analysisNumber(p.goals);return sog>0&&goals!=null?goals/sog*100:null}
function analysisValues(p,seasonRows=players){
 const pct=v=>v==null?'—':f(v,1)+'%';
 const toiPerGame=v=>{const minutes=analysisNumber(v),games=analysisNumber(p.games_played);if(minutes==null||games==null||games<=0)return '—';const seconds=Math.round(minutes*60/games);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
 const minMinutes=seasonRows===players?st.scatterMin:100;
 const rank=key=>{const percentile=analysisPercentile(p,key,seasonRows,minMinutes);return percentile==null?'—':percentile+'%'};
 const shotPct=analysisShotPct(p);
 const scope=p.stats_scope==='all'?analysisText('alla','all'): '5v5';
  const xgRate=analysisRate(p,'xg'),ixg5v5Rate=p.stats_scope==='all'?null:xgRate;
  const ixgPercentile=ixg5v5Rate==null?null:analysisPercentile(p,'xg',seasonRows,minMinutes);
  const ixgValue=ixg5v5Rate==null?'—':f(ixg5v5Rate,2)+(ixgPercentile==null?'':` <em class="analysis-percentile">(${ixgPercentile}%)</em>`);
  const main=[['xGF%',pct(analysisXgf(p))],[analysisText('MÅL%','GOAL%'),pct(analysisGoals(p))],[`xGF / 60 (${scope})`,rank('xgf')],[`xGA / 60 (${scope})`,rank('xga')],['Corsi%',pct(analysisShare(p,'cf_pct','corsi_for','corsi_against'))],['ixG / 60 (5v5)',ixgValue]];
   const per60=count=>{const shots=analysisNumber(count),minutes=analysisNumber(p.toi_total);return shots!=null&&minutes>0?f(shots/minutes*60,1):'—'};
  const other=[...(p.stats_scope==='all'?[['xG / 60 ('+scope+')',xgRate==null?'—':f(xgRate,2)]]:[]),[analysisText('Skott/60','Shots/60'),per60(analysisSog(p))],[analysisText('Skottförsök/60','Shot attempts/60'),per60(p.attempts)],[analysisText('Skott%','Shooting %'),pct(shotPct)],[analysisText('Poäng','Points'),f(p.points)+' ('+f(p.goals)+'+'+f(p.assists)+')'],...(analysisNumber(p.fo)>0?[[analysisText('Tekning % OZ / DZ','Faceoff % OZ / DZ'),(p.ofo_pct==null?'—':f(p.ofo_pct,1)+'%')+' / '+(p.dfo_pct==null?'—':f(p.dfo_pct,1)+'%')],[analysisText('Total tekning %','Total faceoff %'),f(p.fo_pct,1)+'% ('+f(p.fo_won)+'/'+f(p.fo)+')']]:[]),[analysisText('Matcher','Games'),f(p.games_played)],[analysisText('Istid/match','Ice time/game'),toiPerGame(p.toi_total)],[analysisText('5v5-istid/match','5v5 ice time/game'),toiPerGame(p.toi_ev)],['GameScore / '+analysisText('match','game'),f(p.gs_match,2)]];
 return `<div class="analysis-inline" data-eh-i18n-own><div class="analysis-primary">${main.map(([label,value])=>`<span><small>${label}</small><b>${value}</b></span>`).join('')}</div><div class="analysis-secondary">${other.map(([label,value])=>`<span><small>${label}</small><b>${value}</b></span>`).join('')}</div></div>`;
}
function zonePlayerValues(p){
 const number=value=>{const n=analysisNumber(value);return n==null?'—':f(n)};
 const games=analysisNumber(p.games_played);
 const toi=value=>{const minutes=analysisNumber(value);if(minutes==null||!games)return '—';const seconds=Math.round(minutes*60/games);return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
 const rate=value=>{const count=analysisNumber(value),minutes=analysisNumber(p.toi_total);return count!=null&&minutes>0?f(count/minutes*60,1):'—'};
 const shotPct=analysisShotPct(p);
 const values=[[analysisText('Skott/60','Shots/60'),rate(analysisSog(p))],[analysisText('Skottförsök/60','Shot attempts/60'),rate(p.attempts)],[analysisText('Skott%','Shooting %'),shotPct==null?'—':f(shotPct,1)+'%'],[analysisText('Poäng','Points'),number(p.points)+' ('+number(p.goals)+'+'+number(p.assists)+')'],[analysisText('Matcher','Games'),number(p.games_played)],[analysisText('Istid/match','Ice time/game'),toi(p.toi_total)],[analysisText('5v5-istid/match','5v5 ice time/game'),toi(p.toi_ev)],['GameScore / '+analysisText('match','game'),f(p.gs_match,2)]];
 return `<div class="analysis-inline" data-eh-i18n-own><div class="analysis-secondary">${values.map(([label,value])=>`<span><small>${label}</small><b>${value}</b></span>`).join('')}</div></div>`;
}
function profileUrl(name,team,league){const lg=String(league||st.league||'').toUpperCase()==='HA'?'HA':'SHL',q=new URLSearchParams({lag:team||'',liga:lg}),slug=String(name||'').replace(/[øØ]/g,'o').replace(/[æÆ]/g,'ae').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');return `/spelare/${slug}?${q}`}
function profileLink(p){
 // Opens the full player profile in the main site (outside the iframe); the profile resolves name + club.
 const league=String(p.league||st.league||'').toUpperCase()==='HA'?'HA':'SHL';
 const q=new URLSearchParams({lag:p.team||'',liga:league});
 const slug=String(p.player_name||'').replace(/[øØ]/g,'o').replace(/[æÆ]/g,'ae').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
 return `<a class="analysis-profile-link" href="/spelare/${slug}?${q}" target="_top">${analysisText('Full spelarprofil','Full player profile')} · ${esc(p.player_name)} →</a>`;
}
function analysisSelectionCard(p,selectedSeason='current',context='scatter'){
 const previous=previousAnalysisPlayer(p),old=selectedSeason==='previous',shown=old?previous:p,season=old?(D.previousSeason||analysisText('Förra säsongen','Previous season')):(D.season||'2026/27');
 const seasonRows=old?(D.previous_team_player_stats||[]):players;
 const seasonAttr=context==='zone'?'data-zone-season':'data-analysis-season';
 const currentLabel=esc(D.season||'2026/27'),previousLabel=esc(D.previousSeason||analysisText('Förra säsongen','Previous'));
 const note=context==='zone'?analysisText('Skottzonerna visar nuvarande säsong.','The shot zones show the current season.'):analysisText('Punkten visar nuvarande säsong.','The plot point shows the current season.');
 const missing=D.previousLoading&&p.league==='HA'?analysisText('Laddar spelarvärden för','Loading player stats for'):analysisText('Inga sparade spelarvärden för','No saved player stats for');
 const haNote=shown?.league==='HA'&&shown?.stats_scope==='all'?' '+analysisText('HA 2025/26: xG och Corsi från säsongsexporten, alla spelformer. 5v5 och separat slutspelsfilter saknas.','HA 2025/26: xG and Corsi from the season export, all situations. No 5v5 or separate playoff filter.'):shown?.league==='HA'&&shown?.xgf==null?' '+analysisText('HA 2025/26: Corsi gäller alla spelformer; xG/5v5 saknas i den officiella källan.','HA 2025/26: Corsi covers all strengths; the official source has no xG/5v5.'):'';
 return `<div class="analysis-player-compact" data-eh-i18n-own><div class="analysis-card-head"><strong>${esc(p.player_name)} · ${esc(shown?.team||p.team)}</strong><div class="analysis-season-switch" role="group" aria-label="${analysisText('Välj säsong','Choose season')}"><button type="button" ${seasonAttr}="current" aria-pressed="${!old}">${currentLabel}</button><button type="button" ${seasonAttr}="previous" aria-pressed="${old}">${previousLabel}</button></div></div>${shown?(context==='zone'?zonePlayerValues(shown):analysisValues(shown,seasonRows)):`<p class="analysis-season-missing">${missing} ${esc(season)}.</p>`}${old?`<small class="analysis-season-note">${note}${context==='zone'?'':haNote}</small>`:''}${profileLink(p)}</div>`;
}
function renderZonePlayerStats(){
 const el=$('#zonePlayerStats');if(!el)return;
 const p=st.zp&&findPlayer({player_name:st.zp.name,team:st.zp.team});
 if(!p){el.hidden=true;el.innerHTML='';return}
 const tracker=gsRows();
 const gamescore=tracker.find(g=>p.player_id&&g.id!=null&&String(g.id)===String(p.player_id))||tracker.find(g=>analysisKey(g.player_name)===analysisKey(p.player_name)&&analysisKey(g.team)===analysisKey(p.team));
 const shown={...p,gs_match:gamescore?.gs??null};
 el.hidden=false;
 el.innerHTML=`<div class="scatter-selection-title" data-eh-i18n-own><div class="scatter-player-heading"><span class="eyebrow">${analysisText('VALD SPELARE · JÄMFÖRD MED','SELECTED PLAYER · COMPARED WITH')} ${analysisGroup(p)==='D'?analysisText('BACKAR','DEFENDERS'):analysisText('FORWARDS','FORWARDS')}</span><button class="clear-zone-focus" type="button">${analysisText('VISA ALLA','SHOW ALL')}</button></div>${analysisSelectionCard(shown,st.zoneSeason,'zone')}</div>`;
}
function analysisTeamSummary(rows,team){
 if(team==='all'||!['flow','goalshare'].includes(st.chart))return '';
 const selected=rows.filter(p=>p.team===team).sort((a,b)=>a.player_name.localeCompare(b.player_name,'sv'));
 const median=fn=>{const values=selected.map(fn).filter(v=>v!=null).sort((a,b)=>a-b),n=values.length;
 return n?`${f((values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2,1)}% <small>(n=${n})</small>`:'—';};
 const pct=v=>v==null?'—':f(v,1)+'%';
 return `<div class="analysis-team-summary" data-eh-i18n-own>${logo(team)?`<img src="${logo(team)}" alt="">`:''}<div><strong>${esc(team)}</strong><small>${selected.length} ${analysisText('spelare i urvalet · spelarmedian, inte lagets totala andel','players in selection · player median, not the team’s overall share')}</small></div><span><b>${median(analysisXgf)}</b><small>xGF%</small></span><span><b>${median(analysisGoals)}</b><small>${analysisText('MÅL%','GOAL%')}</small></span></div>
 <div class="analysis-roster" role="list" aria-label="${analysisText('Spelare i valt lag','Players on selected team')}">${selected.map(p=>`<button type="button" role="listitem" data-analysis-player="${rows.indexOf(p)}"><span>${esc(p.player_name)}</span><b>xGF% ${pct(analysisXgf(p))}</b><b>${analysisText('MÅL%','GOAL%')} ${pct(analysisGoals(p))}</b></button>`).join('')}</div>`;
}

function chart(){
 // Tekningar: inget positionsfilter, reglaget gäller minsta antal tekningar (30–80, standard 50).
 {const fo=st.chart==='faceoff',r=$('#scatterMin'),lab=r?.closest('label');st.foMin??=50;$('#scatterPosition').hidden=fo;if(r&&lab){let tx=lab.querySelector('.smr-label');if(!tx){tx=document.createElement('span');tx.className='smr-label';tx.setAttribute('data-eh-i18n-own','');if(lab.firstChild?.nodeType===3)lab.firstChild.remove();lab.prepend(tx)}if(fo){r.min=30;r.max=80;r.step=5;r.value=st.foMin;tx.textContent=analysisText('Minsta antal tekningar ','Minimum faceoffs ');$('#scatterMinValue').textContent=st.foMin+' '+analysisText('tekningar','faceoffs');r.setAttribute('aria-label',analysisText('Minsta antal tekningar','Minimum faceoffs'))}else{r.min=30;r.max=100;r.step=5;r.value=st.scatterMin;tx.textContent=analysisText('Minsta 5v5-istid ','Minimum 5v5 ice time ');$('#scatterMinValue').textContent=st.scatterMin+' min';r.setAttribute('aria-label',analysisText('Minsta 5v5-istid i minuter','Minimum 5v5 ice time in minutes'))}}}
 const compactLabels=new URLSearchParams(location.search).get('labels')==='compact';
 const focusedLabels=[...document.querySelectorAll('#scatter .chartpoint.is-active')].map(node=>node.getAttribute('aria-label'));
 const tracker=gsRows(),gsById=new Map(tracker.filter(g=>g.id!=null).map(g=>[String(g.id),g])),gsByName=new Map();
 for(const g of tracker){const key=analysisKey(g.player_name);if(!gsByName.has(key))gsByName.set(key,[]);gsByName.get(key).push(g)}
 const matchGs=p=>{const byId=p.player_id!=null?gsById.get(String(p.player_id)):null;if(byId)return byId;const names=gsByName.get(analysisKey(p.player_name))||[];return names.find(g=>analysisKey(g.team)===analysisKey(p.team))||(names.length===1?names[0]:null)};
 const goalShare=analysisGoals;
 const chartPlayers=players.map(p=>({...p,gs_match:matchGs(p)?.gs??null}));
 const cfg=st.chart==='luck'?{
  x:p=>p.toi_ev/p.games_played,y:p=>p.xg/p.toi_ev*60,ok:p=>p.toi_ev>=10&&p.games_played>0&&p.toi_ev/p.games_played>=5&&p.xg!=null,
  xlabel:'5v5-istid / match (min)',ylabel:'Individuellt xG / 60',xdec:1,ydec:2,trimX:true,
  title:'Individuellt xG per 60 minuter',body:'Y-axeln är spelarens eget förväntade målutfall per 60 minuter i 5v5. X-axeln visar 5v5-istid per match. Minst 30 registrerade 5v5-minuter krävs.'
 }:st.chart==='ixggoals'?{
  x:p=>p.ev_sog_recorded,y:p=>p.xg/p.toi_ev*60,ok:p=>p.xg!=null&&p.ev_sog_recorded!=null,
  xlabel:'Skott på mål (5v5)',ylabel:'Individuellt xG / 60 (5v5)',xdec:0,ydec:2,
  title:'Skott på mål och individuellt xG',body:'X-axeln visar spelarens registrerade skott på mål i 5v5. Y-axeln visar individuellt xG per 60 minuter i 5v5. Högt upp och långt till höger kombinerar skottvolym med skapade chanser. Minst 30 registrerade 5v5-minuter krävs.'
 }:st.chart==='flow'?{
  x:p=>p.xga/p.toi_ev*60,y:p=>p.xgf/p.toi_ev*60,ok:p=>p.toi_ev>=30&&p.xgf!=null&&p.xga!=null,
  xlabel:'xGA / 60 min (5v5)',ylabel:'xGF / 60 min (5v5)',xdec:2,ydec:2,reverseX:true,quadrants:true,
  title:'Förväntade mål för och emot',body:'On-ice xGF och xGA per 60 minuter i 5v5. Lägre xGA ligger åt höger, så övre högra hörnet kombinerar stark offensiv och defensiv. Minst 30 registrerade 5v5-minuter krävs.'
 }:st.chart==='goalshare'?{
  x:analysisXgf,y:goalShare,ok:p=>p.toi_ev>=30&&analysisXgf(p)!=null&&goalShare(p)!=null,
  xlabel:'xGF % (5v5)',ylabel:'Goal Share % (5v5)',xdec:1,ydec:1,quadrants:true,percentQuadrants:true,score:p=>analysisXgf(p)+goalShare(p),
  quadLabels:[['+ MÅL %','− xGF %'],['+ MÅL %','+ xGF %'],['− MÅL %','− xGF %'],['− MÅL %','+ xGF %']],
  title:'Goal Share mot förväntad målandel',body:'Goal Share % visar andelen faktiska mål för när spelaren är på isen. xGF % visar motsvarande andel utifrån skottkvalitet. Referenslinjerna ligger på 50 procent. Minst 30 registrerade 5v5-minuter krävs.'
 }:st.chart==='quality'?{
  x:p=>p.shooting_pct,y:p=>p.goals,ok:p=>analysisSog(p)>0&&p.shooting_pct!=null&&p.goals!=null,
  xlabel:'Skottprocent',ylabel:'Mål',xdec:1,ydec:0,percentX:true,
  title:'Mål och skotteffektivitet',body:'Y-axeln visar antal mål och X-axeln spelarens skottprocent. Högt upp betyder fler mål; längre åt höger betyder bättre utdelning på registrerade skott. Minst 30 registrerade 5v5-minuter krävs.'
 }:st.chart==='gscorsi'?{
  x:p=>p.corsi_against/p.toi_ev*60,y:p=>p.corsi_for/p.toi_ev*60,ok:p=>p.toi_ev>=30&&p.corsi_for!=null&&p.corsi_against!=null,
  xlabel:'CORSI EMOT / 60 min (5v5)',ylabel:'CORSI FÖR / 60 min (5v5)',xdec:1,ydec:1,reverseX:true,score:p=>(p.corsi_for-p.corsi_against)/p.toi_ev*60,
  title:'CORSI FÖR & EMOT',body:'Y-axeln visar Corsi för: lagets skottförsök framåt när spelaren är på isen, per 60 spelade minuter i 5v5. X-axeln visar Corsi emot: motståndarnas skottförsök under samma istid, per 60 minuter. X-axeln är omvänd: färre skottförsök emot ligger åt höger. Övre högra hörnet kombinerar fler försök framåt och färre emot. Minst 30 registrerade 5v5-minuter krävs.'
 }:st.chart==='faceoff'?{
  x:p=>analysisNumber(p.dfo_pct),y:p=>analysisNumber(p.ofo_pct),ok:p=>analysisNumber(p.fo)>=st.foMin&&analysisNumber(p.ofo)>0&&analysisNumber(p.dfo)>0&&p.ofo_pct!=null&&p.dfo_pct!=null,
  xlabel:'Tekning % (defensiv zon)',ylabel:'Tekning % (offensiv zon)',xdec:1,ydec:1,quadrants:true,percentQuadrants:true,ignoreToi:true,score:p=>analysisNumber(p.fo_pct)??0,
  quadLabels:[['+ OFFENSIV ZON','− DEFENSIV ZON'],['+ OFFENSIV ZON','+ DEFENSIV ZON'],['− OFFENSIV ZON','− DEFENSIV ZON'],['− OFFENSIV ZON','+ DEFENSIV ZON']],
  hover:p=>`<span>${esc(p.team)}</span>`,
  title:'Tekningar i offensiv och defensiv zon',body:'Y-axeln visar andelen vunna tekningar i offensiv zon och X-axeln andelen vunna tekningar i defensiv zon, enligt ligans officiella statistik (alla spelformer). Referenslinjerna ligger på 50 procent, så övre högra hörnet vinner tekningar i båda zonerna. Topp 10 namnges efter total tekningsprocent. Minst 50 tekningar totalt krävs.'
 }:{
  x:p=>p.toi_total/p.games_played,y:p=>p.points/p.toi_total*60,ok:p=>p.toi_total>=10&&p.games_played>0&&p.toi_total/p.games_played>=5&&p.points!=null,
  xlabel:'Istid / match (min)',ylabel:'Poäng / 60 min',xdec:1,ydec:2,
  title:'Produktion per spelad minut',body:'Högt upp betyder hög produktion per minut. Minst 30 registrerade 5v5-minuter krävs; små matchunderlag är fortsatt osäkra.'
 };
 const W=window.matchMedia('(max-width:780px)').matches?520:900,selected=st.scatterteam||'all';
 const posok=p=>st.chart==='faceoff'||st.scatterpos==='all'||(st.scatterpos==='D'?/D|^B/.test(p.position||''):p.position&&!/D|^B|^G/.test(p.position));
 const minCtl=document.querySelector('.scatter-min-range');if(minCtl)minCtl.style.display=cfg.ignoreToi&&st.chart!=='faceoff'?'none':'';
 const rows=chartPlayers.filter(p=>p.games_played>0&&(cfg.ignoreToi||analysisNumber(p.toi_ev)>=st.scatterMin)&&cfg.ok(p)&&Number.isFinite(cfg.x(p))&&Number.isFinite(cfg.y(p))&&posok(p)).sort((a,b)=>(b.points||0)-(a.points||0)||a.player_name.localeCompare(b.player_name,'sv'));
 const withoutGoalShare=st.chart==='goalshare'?chartPlayers.filter(p=>p.games_played>0&&p.toi_ev>=st.scatterMin&&analysisXgf(p)!=null&&analysisGoals(p)==null&&posok(p)&&(selected==='all'||p.team===selected)).sort((a,b)=>a.player_name.localeCompare(b.player_name,'sv')):[];
 const missingGoalsNote=withoutGoalShare.length?`<details class="analysis-missing-goals" data-eh-i18n-own><summary>${withoutGoalShare.length} ${analysisText('spelare utan beräkningsbar MÅL%','players without a calculable GOAL%')}</summary><p>${analysisText('Målandel kräver minst ett registrerat mål för eller emot på isen. Saknade mål räknas inte som noll.','Goal share requires at least one recorded goal for or against on ice. Missing goals are not counted as zero.')}</p><p>${withoutGoalShare.map(p=>esc(p.player_name+' · '+p.team)).join(', ')}</p></details>`:'';
 if(!rows.length){
  const message=cfg.ignoreToi?analysisText('Ingen spelare har minst '+st.foMin+' tekningar i det här urvalet. Sänk gränsen eller välj ett annat lag.','No player has at least '+st.foMin+' faceoffs in this selection. Lower the limit or choose another team.'):analysisText('Ingen spelare når minst '+st.scatterMin+' minuter 5v5 i det här urvalet. Sänk minutgränsen eller välj ett annat lag.','No player reaches '+st.scatterMin+' minutes at 5v5 in this selection. Lower the threshold or choose another team.');
  $('#scatter').innerHTML='';$('#scattercount').textContent='0 spelare';$('#scatterHover').hidden=true;
  $('#charttip').textContent=message;
  $('#chartaside').innerHTML='<div><span class="eyebrow">LÄS SPELET</span><h3>'+esc(cfg.title)+'</h3><p>'+esc(message)+'</p></div>';
  return;
 }
 const {minX,maxX,minY,maxY}=analysisChartBounds(cfg,rows.map(cfg.x),rows.map(cfg.y));
 const X=v=>cfg.reverseX?72+(maxX-v)/(maxX-minX)*(W-124):72+(v-minX)/(maxX-minX)*(W-124),Y=v=>392-(v-minY)/(maxY-minY)*330;
 const score=p=>cfg.score?cfg.score(p):cfg.quadrants?(cfg.y(p)-cfg.x(p)):cfg.y(p);
 const topRows=[...rows].sort((a,b)=>score(b)-score(a)||cfg.y(b)-cfg.y(a)||(b.points||0)-(a.points||0)).slice(0,10),top=new Set(topRows);
 const labelRows=selected==='all'?topRows:rows.filter(p=>p.team===selected),labelled=new Set(labelRows);
 let svg='<defs><filter id="labelShadow" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity=".55"/></filter></defs>';
 for(let i=0;i<=4;i++){
  const yvTick=minY+(maxY-minY)*i/4,xvTick=minX+(maxX-minX)*i/4;
  svg+=`<path d="M72 ${Y(yvTick)}H${W-52}" class="scatter-grid"/><path d="M${X(xvTick)} 62V392" class="scatter-grid"/><text x="57" y="${Y(yvTick)+5}" class="axis-label" text-anchor="end">${f(yvTick,cfg.ydec)}</text><text x="${X(xvTick)}" y="428" class="axis-label" text-anchor="middle">${f(xvTick,cfg.xdec)}</text>`;
 }
 svg+=`<path d="M72 62V392H${W-52}" class="scatter-axis"/><text x="72" y="29" class="axis-title">${cfg.ylabel}</text><text x="${W/2}" y="466" text-anchor="middle" class="axis-title">${cfg.xlabel}</text>`;
 if(cfg.quadrants&&rows.length){
  const toi=rows.reduce((s,p)=>s+p.toi_ev,0),refX=cfg.percentQuadrants?50:rows.reduce((s,p)=>s+p.xga,0)/toi*60,refY=cfg.percentQuadrants?50:rows.reduce((s,p)=>s+p.xgf,0)/toi*60,rx=X(refX),ry=Y(refY);
  svg+=`<path d="M${rx} 62V392" stroke="#8b9ab0" stroke-dasharray="5 5" opacity=".7"/><path d="M72 ${ry}H${W-52}" stroke="#8b9ab0" stroke-dasharray="5 5" opacity=".7"/>`;
  const q=(x,y,a,b,anchor='start')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="13" font-weight="800"><tspan fill="${a.trim().startsWith('+')?'#56d489':'#f06468'}">${a}</tspan><tspan x="${x}" dy="16" fill="${b.trim().startsWith('+')?'#56d489':'#f06468'}">${b}</tspan></text>`,ql=cfg.quadLabels||[['+ OFFENSIV','− DEFENSIV'],['+ OFFENSIV','+ DEFENSIV'],['− OFFENSIV','− DEFENSIV'],['− OFFENSIV','+ DEFENSIV']];
  svg+=q(82,82,...ql[0])+q(W-62,82,...ql[1],'end')+q(82,353,...ql[2])+q(W-62,353,...ql[3],'end');
 }
 const ordered=[...rows].sort((a,b)=>Number((selected!=='all'&&a.team===selected)||top.has(a))-Number((selected!=='all'&&b.team===selected)||top.has(b)));
 ordered.forEach(p=>{const x=X(cfg.x(p)),y=Y(cfg.y(p)),url=logo(p.team),highlight=selected==='all'?top.has(p):p.team===selected,muted=selected!=='all'&&p.team!==selected,size=highlight?32:24,radius=highlight?18:13.5;svg+=`<g class="chartpoint${highlight?' is-highlighted':''}${muted?' is-muted':''}" role="button" tabindex="0" aria-label="${esc(p.player_name+' · '+p.team)}" data-player="${rows.indexOf(p)}" data-x="${x}" data-y="${y}" data-size="${size}" data-radius="${radius}" transform="translate(${x},${y})"><title>${esc(p.player_name+' · '+p.team)}</title><circle class="point-disc" r="${radius}"/>${url?`<image href="${url}" x="${-size/2}" y="${-size/2}" width="${size}" height="${size}"/>`:`<text class="point-fallback" text-anchor="middle" y="4">${esc(p.team.slice(0,3).toUpperCase())}</text>`}</g>`;});
 const placed=[],overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 [...labelled].sort((a,b)=>cfg.y(b)-cfg.y(a)).forEach(p=>{const x=X(cfg.x(p)),y=Y(cfg.y(p)),name=p.player_name,tw=Math.max(42,Math.min(132,name.length*(compactLabels?4.4:5.1)+(compactLabels?6:8))),th=compactLabels?14:16,offsets=[];if(compactLabels){offsets.push([20,-th/2],[-tw-20,-th/2],[-tw/2,23],[-tw/2,-th-23],[14,16],[-tw-14,16],[14,-th-16],[-tw-14,-th-16]);}else for(let n=0;n<4;n++){offsets.push([-tw/2,18+n*20],[-tw/2,-36-n*20],[17+n*8,-9],[-tw-17-n*8,-9]);}let best;for(const [dx,dy] of offsets){const box={x:Math.max(74,Math.min(W-54-tw,x+dx)),y:Math.max(36,Math.min(388-th,y+dy)),w:tw,h:th},score=placed.reduce((s,b)=>s+overlap(box,b),0)+Math.hypot(box.x+tw/2-x,box.y+th/2-y)*.02;if(!best||score<best.score)best={...box,score};if(score===0)break;}placed.push(best);const ax=Math.max(best.x,Math.min(best.x+tw,x)),ay=Math.max(best.y,Math.min(best.y+th,y));svg+=(compactLabels?'':`<path class="point-leader" d="M${x} ${y}L${ax} ${ay}"/>`)+`<g class="scatter-label" role="button" tabindex="0" data-label-player="${rows.indexOf(p)}" aria-label="${esc(p.player_name)}" transform="translate(${best.x},${best.y})"><rect width="${tw}" height="${th}" rx="3"/><text x="${compactLabels?3:4}" y="${compactLabels?10:11.5}">${esc(name)}</text></g>`;});
 svg+=`<text x="14" y="470" font-family="Oswald, 'Arial Narrow', sans-serif" font-size="13" font-weight="700" letter-spacing="1.2" fill="#cbd5e1" fill-opacity=".55" pointer-events="none">EXPECTEDHOCKEY.SE</text>`;
 const plot=$('#scatter');plot.classList.add('scatter-dark');plot.classList.toggle('scatter-compact-labels',compactLabels);plot.setAttribute('viewBox',`0 0 ${W} 480`);plot.style.aspectRatio=W+'/480';plot.innerHTML=svg;$('#scattercount').textContent=rows.length+' spelare';
 $('#chartaside').innerHTML=`<div><span class="eyebrow">LÄS SPELET</span><h3>${cfg.title}</h3><p>${cfg.body.replace('Minst 30 registrerade 5v5-minuter krävs',`Minst ${st.scatterMin} registrerade 5v5-minuter krävs`).replace('Minst 50 tekningar totalt krävs',`Minst ${st.foMin} tekningar totalt krävs`)}</p></div><div class="insight"><span class="eyebrow">URVAL</span><b>${st.scatterpos==='D'?'Backar':st.scatterpos==='F'?'Forwards':'Alla positioner'} · ${selected==='all'?'hela ligan':esc(selected)}</b><p>${selected==='all'?'Topp 10 i vald analys namnges. Välj ett lag för att märka ut samtliga av lagets spelare.':'Alla spelare i valt positionsurval ligger kvar; '+esc(selected)+' är markerat i färg med spelarnamn.'}</p></div>`;
 const overview=`<span class="eyebrow">${selected==='all'?'ALLA SPELARE · TOPP 10 NAMNGES':'LAGET MARKERAT · LIGAN KVAR'}</span><p>${rows.length} spelare på exakta datapositioner. Loggor får överlappa i täta kluster. Hovra för namn; Klicka på ett namn eller en logga för spelarfokus. Ctrl-klick (⌘ på Mac) väljer fler spelare.</p>`+analysisTeamSummary(rows,selected)+missingGoalsNote;$('#charttip').innerHTML=overview;$('#scatterHover').hidden=true;
 function clearFocus(){plot.classList.remove('has-player-focus');plot.querySelectorAll('.focus-annotation').forEach(n=>n.remove());plot.querySelectorAll('.chartpoint').forEach(n=>{n.classList.remove('is-active','is-deemphasized');const size=Number(n.dataset.size),circle=n.querySelector('.point-disc'),image=n.querySelector('image');if(circle)circle.setAttribute('r',n.dataset.radius);if(image){image.setAttribute('x',-size/2);image.setAttribute('y',-size/2);image.setAttribute('width',size);image.setAttribute('height',size)}})}
 function focusPlayer(el,p,add){
  const prior=add?[...plot.querySelectorAll('.chartpoint.is-active')].filter(n=>n!==el):[];
  const remove=add&&el.classList.contains('is-active'),chosen=remove?prior:[...prior,el];
  clearFocus();
  plot.classList.toggle('has-player-focus',chosen.length>0);
  chosen.forEach(node=>{
   node.classList.add('is-active');
   const player=rows[+node.dataset.player],circle=node.querySelector('.point-disc'),image=node.querySelector('image');
   if(circle)circle.setAttribute('r','24');
   if(image){image.setAttribute('x','-21');image.setAttribute('y','-21');image.setAttribute('width','42');image.setAttribute('height','42')}
   plot.appendChild(node);
   const x=Number(node.dataset.x),y=Number(node.dataset.y),labelY=y>320?y-34:y+39,halfWidth=Math.max(48,Math.min(118,Math.max(player.player_name.length*4.2,player.team.length*3.5))),textX=Math.max(halfWidth+10,Math.min(W-halfWidth-10,x));
   plot.insertAdjacentHTML('beforeend',`<g class="focus-annotation" pointer-events="none"><text x="${textX}" y="${labelY}" text-anchor="middle">${esc(player.player_name)}</text><text class="focus-team" x="${textX}" y="${labelY+15}" text-anchor="middle">${esc(player.team)}</text></g>`);
  });
  plot.querySelectorAll('.chartpoint').forEach(n=>n.classList.toggle('is-deemphasized',chosen.length>0&&!n.classList.contains('is-active')));
 }
 function renderSelection(){
  const act=[...plot.querySelectorAll('.chartpoint.is-active')].map(n=>rows[+n.dataset.player]);
  // Embedded chart (xG tab, Lagdata) hides the side panel: show the profile links right under the plot instead.
  let embedLinks=$('#embedProfileLinks');if(!embedLinks){embedLinks=document.createElement('div');embedLinks.id='embedProfileLinks';plot.insertAdjacentElement('afterend',embedLinks)}
  embedLinks.innerHTML=act.map(profileLink).join('');
  if(!act.length){$('#charttip').innerHTML=overview;return;}
  $('#charttip').innerHTML=`<div class="scatter-selection-title"><div class="scatter-player-heading"><span class="eyebrow">${act.length>1?analysisText('JÄMFÖR SPELARE · POSITIONSPERCENTILER','COMPARE PLAYERS · POSITION PERCENTILES'):`${analysisText('VALD SPELARE · JÄMFÖRD MED','SELECTED PLAYER · COMPARED WITH')} ${analysisGroup(act[0])==='D'?analysisText('BACKAR','DEFENDERS'):analysisText('FORWARDS','FORWARDS')}`}</span><button class="clear-scatter-focus" type="button">${analysisText('VISA ALLA','SHOW ALL')}</button></div>${act.map(p=>analysisSelectionCard(p,st.analysisSeason)).join('<hr style="border:0;border-top:1px solid rgba(255,255,255,.08);margin:10px 0">')}</div>${analysisTeamSummary(rows,selected)}`;
 }
 function show(el,details=true){const p=rows[+el.dataset.player],tip=$('#scatterHover');if(details){const multi=!!window.__ehMulti;window.__ehMulti=false;if(el.classList.contains('is-active')&&!multi){clearFocus();$('#charttip').innerHTML=overview;tip.hidden=true;return}focusPlayer(el,p,multi);renderSelection();tip.hidden=true;return}tip.innerHTML=`<strong>${esc(p.player_name)}</strong>${cfg.hover?cfg.hover(p):''}`;tip.hidden=false;const r=el.getBoundingClientRect(),wrap=$('#scatterWrap').getBoundingClientRect(),w=tip.offsetWidth;tip.style.left=Math.max(8,Math.min(wrap.width-w-8,r.left-wrap.left+r.width/2-w/2))+'px';tip.style.top=Math.max(8,r.top-wrap.top-tip.offsetHeight-8)+'px';}
 window.__ehRefreshAnalysisCard=()=>{if(plot.querySelector('.chartpoint.is-active'))renderSelection();renderZonePlayerStats()};
 $('#charttip').onclick=e=>{const season=e.target.closest('[data-analysis-season]');if(season){st.analysisSeason=season.dataset.analysisSeason;renderSelection();return}if(e.target.closest('.clear-scatter-focus')){clearFocus();$('#charttip').innerHTML=overview;return}const button=e.target.closest('[data-analysis-player]');if(!button)return;const point=plot.querySelector(`[data-player="${button.dataset.analysisPlayer}"]`);if(point)show(point);};
 plot.querySelectorAll('[data-player]').forEach(el=>{el.addEventListener('click',e=>{window.__ehMulti=e.ctrlKey||e.metaKey||e.shiftKey},true);wire(el,()=>show(el));el.onmouseenter=()=>show(el,false);el.onfocus=()=>show(el,false);el.onmouseleave=()=>{$('#scatterHover').hidden=true};el.onblur=()=>{$('#scatterHover').hidden=true};el.addEventListener('keydown',e=>{if(e.key==='Escape')$('#scatterHover').hidden=true})});
 plot.querySelectorAll('[data-label-player]').forEach(label=>{
  const choose=e=>{const point=plot.querySelector(`.chartpoint[data-player="${label.dataset.labelPlayer}"]`);if(point){window.__ehMulti=e.ctrlKey||e.metaKey;show(point)}};
  label.onclick=choose;label.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(e)}};
 });
 focusedLabels.forEach((label,index)=>{const point=[...plot.querySelectorAll('.chartpoint')].find(node=>node.getAttribute('aria-label')===label);if(point){window.__ehMulti=index>0;show(point)}});
}
let trackerUrl=null,trackerRequest=0;
function readTrackerAssignment(source,name){const match=new RegExp('\\bconst\\s+'+name+'\\s*=\\s*').exec(source);if(!match)throw new Error('Trackerdata saknas: '+name);const start=match.index+match[0].length,open=source[start];if(open!=='['&&open!=='{')throw new Error('Ogiltig trackerdata: '+name);const stack=[];let quoted=false,escaped=false;for(let i=start;i<source.length;i++){const c=source[i];if(quoted){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quoted=false;continue}if(c==='"')quoted=true;else if(c==='['||c==='{')stack.push(c);else if(c===']'||c==='}'){const previous=stack.pop();if((c===']'&&previous!=='[')||(c==='}'&&previous!=='{'))throw new Error('Ogiltiga parenteser i '+name);if(!stack.length)return JSON.parse(source.slice(start,i+1))}}throw new Error('Ofullständig trackerdata: '+name)}
function trackerDocument(template,cloud,league){if(!template.includes('const DB=[];')||!template.includes('const TEAMS={};'))throw new Error('Trackermallen saknar datafält');let db=readTrackerAssignment(cloud,'DB'),teams=readTrackerAssignment(cloud,'TEAMS');if(!Array.isArray(db)||!teams||typeof teams!=='object'||Array.isArray(teams))throw new Error('Ogiltigt trackerunderlag');/* Felmärkta i Hudl: har inte spelat för laget den här säsongen. */const HIDE=new Set(['Oula Palve']);db=db.filter(p=>!HIDE.has(p.n));for(const t of Object.values(teams))if(Array.isArray(t?.players))t.players=t.players.filter(p=>!HIDE.has(p.n));const safe=value=>JSON.stringify(value).replace(/</g,'\\u003c');let html=template.replace('const DB=[];','const DB='+safe(db)+';').replace('const TEAMS={};','const TEAMS='+safe(teams)+';');const init="let sel=[],tab='xGF',roll=1,showPrev=false,rosterPosition='F';";if(!html.includes(init)||!html.includes("gameScore:{"))throw new Error('Trackermallen saknar Game Score-fliken');html=html.replace(init,"let sel=DB.filter(p=>Array.isArray(p.data)&&p.data.some(d=>d.nx!=null&&!d.gap)).sort((a,b)=>b.data.reduce((t,g)=>t+(g.nx||0),0)-a.data.reduce((t,g)=>t+(g.nx||0),0)).slice(0,3).map((p,i)=>({...p,color:COLORS[i%COLORS.length]})),tab='cumNetXG',roll=1,showPrev=false,rosterPosition='F';");if(league==='HA'){const season=/20\d{2}\/\d{2}/.exec(cloud)?.[0]||'2026/27';html=html.replace('SHL Spelartracker','Hockeyallsvenskan Spelartracker').replace('SHL SPELARTRACKER','HOCKEYALLSVENSKAN SPELARTRACKER').replace('SHL 2026/27','Hockeyallsvenskan '+season)}const styles='<style id="comparison-embed-layout">html,body{min-height:0!important;height:auto!important;overflow:hidden!important;background:#101620!important;color:#e2e8f0}body,canvas{touch-action:pan-y pinch-zoom}.shl-outer{width:100%!important;left:0!important;margin-left:0!important}.hdr,.ftr{display:none!important}</style>';const bridge='<script>(()=>{if(window.parent===window)return;let queued=false,lastHeight=0;function measure(){queued=false;const height=Math.ceil(document.body.getBoundingClientRect().height);if(height<200||Math.abs(height-lastHeight)<3)return;lastHeight=height;window.parent.postMessage({type:"expectedhockey:comparison-height",height},"*")}function schedule(){if(!queued){queued=true;requestAnimationFrame(measure)}}new ResizeObserver(schedule).observe(document.body);window.addEventListener("load",schedule);if(document.fonts)document.fonts.ready.then(schedule);schedule()})();</script>';return html.replace('</head>',styles+'</head>').replace('</body>',bridge+'</body>')}
async function trendOptions(){const token=++trackerRequest,frame=$('#originalTracker'),loading=$('#trackerLoading'),file=st.league==='HA'?'ha_spelartracker.html':'shl_spelartracker.html',previewUrl='https://vgegubrohcaraocfgjog.supabase.co/storage/v1/object/public/graph-images/tools/'+file.replace('.html','_preview.html');loading.hidden=false;loading.textContent='Laddar GameScore-grafen …';frame.hidden=true;frame.style.height='1900px';try{const version='?v='+Math.floor(Date.now()/600000),locked=document.documentElement.classList.contains('eh-locked'),[templateResponse,cloud]=await Promise.all([fetch('/spelartracker-renderer.html'+version),
 /* Medlem: hela filen ur member-tools. Gratis: förhandsvisningen med bara topp 3. */
 (async()=>{if(!locked&&window.__ehMemberToolText){try{return await window.__ehMemberToolText(file)}catch{}}const r=await fetch(previewUrl+version);if(r.ok)return r.text();return window.__ehMemberToolText?window.__ehMemberToolText(file):Promise.reject(new Error('Trackerfil saknas'))})()]);if(!templateResponse.ok)throw new Error('Trackerfil saknas');const template=await templateResponse.text();st.trackerLocked=locked;if(token!==trackerRequest)return;const doc=trackerDocument(template,cloud,st.league),blob=URL.createObjectURL(new Blob([doc],{type:'text/html'}));if(trackerUrl)URL.revokeObjectURL(trackerUrl);trackerUrl=blob;frame.onload=()=>{if(token!==trackerRequest)return;loading.hidden=true;frame.hidden=false;const resize=()=>{try{const height=Math.ceil(frame.contentDocument?.body?.getBoundingClientRect().height||0);if(height>200&&height<20000)frame.style.height=height+'px'}catch{}};setTimeout(resize,100);setTimeout(resize,500)};frame.src=blob}catch(error){if(token!==trackerRequest)return;loading.innerHTML='GameScore-grafen kunde inte laddas. <button type="button" class="tracker-retry">FÖRSÖK IGEN</button>';loading.querySelector('button').onclick=()=>trendOptions(true);console.warn('Spelarstats: tracker kunde inte laddas',error)}}
window.addEventListener('message',event=>{if(event.source!==$('#originalTracker')?.contentWindow)return;if(!['expectedhockey:comparison-height','expectedhockey:skater-tracker-height'].includes(event.data?.type))return;const height=Math.ceil(Number(event.data.height));if(height>200&&height<20000)$('#originalTracker').style.height=height+'px'});
function trend(){}
async function svgPng(svg){
 const view=(svg.getAttribute('viewBox')||'0 0 600 540').split(/\s+/).map(Number),w=view[2]||600,h=view[3]||540,copy=svg.cloneNode(true),ns='http://www.w3.org/2000/svg';
 copy.setAttribute('xmlns',ns);copy.setAttribute('width',w);copy.setAttribute('height',h);
 await Promise.all([...copy.querySelectorAll('image')].map(async img=>{let href=img.getAttribute('href')||img.getAttributeNS('http://www.w3.org/1999/xlink','href');if(!href)return;try{const response=await fetch(new URL(href,location.href));if(!response.ok)throw new Error('Logga kunde inte hämtas');const blob=await response.blob(),data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});img.setAttribute('href',data)}catch{img.remove()}}));
 copy.querySelectorAll('[tabindex]').forEach(el=>el.removeAttribute('tabindex'));
 const styles=[...document.styleSheets].map(sheet=>{try{return [...sheet.cssRules].map(rule=>rule.cssText).join('\n')}catch{return ''}}).join('\n'),style=document.createElementNS(ns,'style');style.textContent=styles;
 const bg=document.createElementNS(ns,'rect');bg.setAttribute('x',view[0]);bg.setAttribute('y',view[1]);bg.setAttribute('width',w);bg.setAttribute('height',h);bg.setAttribute('fill',svg.id==='scatter'?(svg.classList.contains('scatter-dark')?'#151e2b':'#f4f7fa'):'#101620');
 copy.prepend(bg);copy.prepend(style);
 const brand=document.createElementNS(ns,'text'),scatter=svg.id==='scatter';brand.textContent='ExpectedHockey.se';brand.setAttribute('x',scatter?view[0]+22:view[0]+w/2);brand.setAttribute('y',scatter?view[1]+h-25:view[1]+22);brand.setAttribute('text-anchor',scatter?'start':'middle');brand.setAttribute('style',`fill:#d4b777;stroke:#0b111b;stroke-width:${scatter?2.5:2}px;paint-order:stroke;stroke-linejoin:round;font-family:Inter,Arial,sans-serif;font-size:${scatter?16:14}px;font-weight:800;letter-spacing:.7px`);copy.append(brand);
 const source=new XMLSerializer().serializeToString(copy),blob=new Blob([source],{type:'image/svg+xml;charset=utf-8'}),url=URL.createObjectURL(blob);
 return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>{const scale=2,canvas=document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;const ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.drawImage(image,0,0,w,h);URL.revokeObjectURL(url);canvas.toBlob(png=>png?resolve(png):reject(new Error('PNG kunde inte skapas')),'image/png')};image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Grafiken kunde inte läsas'))};image.src=url});
}
function savePng(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`expectedhockey-${name}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function copyVisual(button){
 const svg=$(button.dataset.copyTarget);if(!svg)return;const original=button.textContent,png=svgPng(svg);button.disabled=true;button.textContent='KOPIERAR…';
 try{if(navigator.clipboard?.write&&window.ClipboardItem){await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);button.textContent='KOPIERAD';}else{savePng(await png,button.dataset.copyName);button.textContent='PNG SPARAD';}}
 catch{try{savePng(await png,button.dataset.copyName);button.textContent='PNG SPARAD';}catch{button.textContent='FÖRSÖK IGEN'}}
 setTimeout(()=>{button.disabled=false;button.textContent=original},1800);
}
function status(){let total=zs.filter(z=>z.strength==='all').reduce((s,z)=>s+z.shots,0),ev=zs.filter(z=>z.strength==='5v5').reduce((s,z)=>s+z.shots,0),pp=zs.filter(z=>z.strength==='pp').reduce((s,z)=>s+z.shots,0);$('#datasummary').innerHTML=`<p>Statistik för säsongen 2026/27. ${st.league}: ${players.length} spelare och ${zs.length} zonrader.</p><p>Rinkarnas grundkälla är klassade skotthändelser. Zonrinkarna visar totalen: ${total} zonklassade avslut i alla spelformer.</p><p>Koordinater från rinkens högra halva roteras till samma anfallsriktning före zonklassning. Zonrinkarna räknar endast avslut mellan mållinjen och offensiv blålinje. Skott % betyder mål / registrerade skott på mål.</p>`;}
function renderZoneDisplayControls(){
 for(const group of ['teamdisplay','teamagainstdisplay']){
  const control=document.querySelector('[data-group="'+group+'"]');
  control.parentElement.querySelector('span').textContent=analysisText('ETIKETT','LABEL');
  control.querySelector('[data-value="value"]').textContent=analysisText('VÄRDE','VALUE');
 }
}
function render(){renderZoneDisplayControls();cards();table();zoneLeaders();teamRink();teamAgainstRink();goalieRink();chart();status();trend();document.querySelectorAll('[data-group]').forEach(g=>g.querySelectorAll('button').forEach(b=>{let a=st[g.dataset.group]===b.dataset.value;b.classList.toggle('active',a);b.setAttribute('aria-pressed',String(a))}));document.querySelector('[data-group="teamrate"] [data-value="p60"]').disabled=st.teammetric==='pct';document.querySelector('[data-group="teamagainstrate"] [data-value="p60"]').disabled=st.teamagainstmetric==='pct';window.__ehTranslateRoot?.(document.body);}
function set(k,v){st[k]=v;if(k==='teammetric'&&v==='pct')st.teamrate='total';if(k==='teamagainstmetric'&&v==='pct')st.teamagainstrate='total';if(k==='league'){try{localStorage.setItem('eh-last-player-league',v)}catch{}selectLeague();$('#search').value='';trendOptions(true)}if(k==='strength'){st.sort=v==='gs'?'gs':v==='shots'?'attempts':'points';st.dir=-1}if(k==='league'){st.sort='points';st.dir=-1;st.zp=null;st.playerzone=null;st.zoneSeason='current';document.documentElement.dataset.zoneteam='all';}if(k==='league'||k==='strength')st.lockedOrder=null;$('#zonedetail').textContent='Välj en zon för topp 3. Riktiga namn och värden från zonstatistiken.';$('#teamdetail').textContent='Välj en zon för alla lag, mål/skott och faktisk skottprocent.';st.againstzone=null;$('#againstDetail').textContent='Välj en zon för att jämföra lagen defensivt.';render();}
document.querySelectorAll('[data-group]').forEach(g=>g.onclick=e=>{let b=e.target.closest('button');if(b)set(g.dataset.group,b.dataset.value)});document.querySelectorAll('.copy-visual').forEach(button=>button.onclick=()=>copyVisual(button));$('#search').oninput=()=>{st.lockedOrder=null;st.sort??=st.strength==='shots'?'attempts':'points';table()};$('#team').onchange=()=>{st.lockedOrder=null;st.sort??=st.strength==='shots'?'attempts':'points';table()};$('#position').onchange=()=>{st.lockedOrder=null;st.sort=$('#position').value==='G'?'sv_pct':st.strength==='gs'?'gs':st.strength==='shots'?'attempts':'points';st.dir=-1;table()};$('#rinkteam').onchange=()=>{st.teamzone=null;if($('#rinkteam').value==='all')$('#teamdetail').textContent='Välj en zon för uppdaterade detaljer.';teamRink()};$('#strengthnote').onclick=e=>{const button=e.target.closest('button');if(!button)return;const visibleOrder=[...$('#tbody').querySelectorAll('tr[data-pname]')].map(tr=>tr.dataset.pteam+'|'+tr.dataset.pname);if(button.hasAttribute('data-shotstrength'))st.shot5v5=!st.shot5v5;else if(button.hasAttribute('data-points5v5'))st.points5v5=!st.points5v5;else if(button.hasAttribute('data-shotmode'))st.shotmode=button.dataset.shotmode;else if(button.hasAttribute('data-pointmode'))st.pointmode=button.dataset.pointmode;else if(button.hasAttribute('data-ppmode'))st.ppmode=button.dataset.ppmode;else return;if(st.pointmode!=='tot')st.projection52=false;const strengthChanged=button.hasAttribute('data-points5v5');st.lockedOrder=st.projection52||strengthChanged?null:visibleOrder.length?visibleOrder:null;st.sort=st.projection52||strengthChanged?'points':null;st.dir=-1;table();zoneLeaders();window.__ehTranslateRoot?.($('#strengthnote'))};$('#strengthnote').onchange=e=>{if(!e.target.matches('[data-projection52]'))return;st.projection52=e.target.checked;st.pointmode='tot';st.lockedOrder=null;st.sort='points';st.dir=-1;table();window.__ehTranslateRoot?.($('#strengthnote'))};$('#tbody').onclick=e=>{let tr=e.target.closest('tr[data-pname]');if(!tr)return;st.zp={name:tr.dataset.pname,team:tr.dataset.pteam};st.zoneSeason='current';if(document.documentElement.classList.contains('eh-locked'))st.metric='goals';render();$('#zones').scrollIntoView({behavior:'smooth',block:'start'})};$('#zonedetail').addEventListener('click',e=>{if(e.target.closest('.zp-clear')){st.zp=null;zoneLeaders();return}let it=e.target.closest('[data-pname]');if(it){st.zp={name:it.dataset.pname,team:it.dataset.pteam};zoneLeaders()}});$('#zonedetail').addEventListener('keydown',e=>{let it=e.target.closest('[data-pname]');if(it&&(e.key==='Enter'||e.key===' ')){e.preventDefault();it.click()}});$('#zonePlayerStats').addEventListener('click',e=>{const season=e.target.closest('[data-zone-season]');if(season){st.zoneSeason=season.dataset.zoneSeason;renderZonePlayerStats();return}if(e.target.closest('.clear-zone-focus')){st.zp=null;zoneLeaders()}});$('#thead').onclick=e=>{let b=e.target.closest('[data-sort]');if(!b||b.disabled)return;st.dir=st.sort===b.dataset.sort?-st.dir:-1;st.sort=b.dataset.sort;st.lockedOrder=null;table()};$('#playermin').onchange=zoneLeaders;$('#zoneteam').onchange=()=>{st.zp=null;document.documentElement.dataset.zoneteam=$('#zoneteam').value;zoneLeaders();if(st.playerzone)playerZoneDetail(st.playerzone);window.dispatchEvent(new Event('eh-zoneteam'))};$('#teammin').onchange=()=>{st.teamzone=null;teamRink();$('#teamdetail').textContent='Välj en zon för uppdaterad laglista.'};$('#againstRinkTeam').onchange=()=>{st.againstzone=null;teamAgainstRink();$('#againstDetail').textContent='Välj en zon för att jämföra lagen defensivt.'};$('#againstTeamMin').onchange=teamAgainstRink;$('#goalieTeam').onchange=()=>{goalieOptions();goalieRink()};$('#goalieSelect').onchange=$('#goalieMin').onchange=$('#goalieMetric').onchange=goalieRink;$('#scatterTeam').onchange=()=>{st.scatterteam=$('#scatterTeam').value;chart()};$('#scatterPosition').onchange=()=>{st.scatterpos=$('#scatterPosition').value;chart()};$('#scatterMin').oninput=e=>{$('#scatterMinValue').textContent=e.target.value+(st.chart==='faceoff'?' '+analysisText('tekningar','faceoffs'):' min')};$('#scatterMin').onchange=e=>{if(st.chart==='faceoff')st.foMin=Number(e.target.value);else st.scatterMin=Number(e.target.value);chart()};window.addEventListener('eh-official-stats-ready',()=>{players=canonicalPlayers(D.team_player_stats.filter(p=>p.league===st.league));render()});window.addEventListener('eh-language-change',()=>{render();const frame=$('#originalTracker');window.__ehTranslateRoot?.(frame?.contentDocument?.body);if(frame?.contentDocument?.documentElement)frame.contentDocument.documentElement.lang=window.__ehLang?.()||'sv'});window.addEventListener('eh-access-change',()=>{const locked=document.documentElement.classList.contains('eh-locked');if(locked)st.metric='goals';render();if(st.trackerLocked!==locked){st.trackerLocked=locked;trendOptions(true)}});selectLeague();trendOptions(true);render();





