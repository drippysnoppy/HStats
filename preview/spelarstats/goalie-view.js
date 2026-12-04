function goalieLeagueRows(){const d=window.GOALIE_DATA||{},src=(typeof st!=='undefined'&&st.goaliestrength==='5v5')?(d.rows5||[]):(d.rows||[]);return src.filter(r=>r.league===st.league)}
function gsax(r){return r&&r.xga!=null&&r.xg_ga!=null?r.xga-r.xg_ga:null}
function goalieRows(){const team=$('#goalieTeam')?.value||'all';return goalieLeagueRows().filter(r=>team==='all'||r.team===team)}
function savePct(r){return r&&r.shots>0&&r.saves>=0&&r.saves<=r.shots?r.saves/r.shots*100:null}
function goalieOptions(){
 const all=(window.GOALIE_DATA?.goalies||[]).filter(r=>r.league===st.league),teamSelect=$('#goalieTeam'),leagueChanged=teamSelect.dataset.league!==st.league,previousTeam=leagueChanged?'all':teamSelect.value||'all',teams=[...new Set(all.map(r=>r.team))].sort((a,b)=>a.localeCompare(b,'sv'));
 teamSelect.innerHTML='<option value="all">Alla lag</option>'+teams.map(t=>`<option>${esc(t)}</option>`).join('');teamSelect.value=teams.includes(previousTeam)?previousTeam:'all';teamSelect.dataset.league=st.league;
 const list=all.filter(r=>teamSelect.value==='all'||r.team===teamSelect.value).sort((a,b)=>a.name.localeCompare(b.name,'sv')),goalieSelect=$('#goalieSelect'),previousGoalie=leagueChanged?'all':goalieSelect.value||'all';
 goalieSelect.innerHTML='<option value="all">Alla målvakter · zonledare</option>'+list.map(r=>`<option value="${esc(r.key)}">${esc(r.name)} · ${esc(r.team)}</option>`).join('');goalieSelect.value=list.some(r=>r.key===previousGoalie)?previousGoalie:'all';
}
function goalieRink(){
 st.goaliestrength??='all';if($('#goalieMetric').value==='gsax'&&document.documentElement.classList.contains('eh-locked')){$('#goalieMetric').value='sv';parent.postMessage({type:'eh-paywall'},location.origin)}const five=st.goaliestrength==='5v5';
 {const m=$('#goalieMetric').value,pgBox=$('#goaliePerGame');if(pgBox){pgBox.closest('label').hidden=!(m==='shots'||m==='saves');if(!pgBox.dataset.wired){pgBox.dataset.wired='1';pgBox.onchange=goalieRink}}}
 const data=window.GOALIE_DATA,leagueRows=goalieLeagueRows(),rows=goalieRows(),min=+$('#goalieMin').value,selected=$('#goalieSelect').value,metric=$('#goalieMetric').value,team=$('#goalieTeam').value,c=data.coverage[st.league];
 const gp=new Map((data.goalies||[]).map(g=>[g.key,+g.games||0])),pg=(n,r)=>{const g=gp.get(r.goalie_key);return g>0?n/g:null};
 // Per match: skott emot och räddningar delat med målvaktens matcher, så den som spelat mest inte vinner automatiskt.
 const perGame=$('#goaliePerGame')?.checked!==false;
 const val=(r,by=metric)=>by==='gsax'?gsax(r):by==='sv'?savePct(r):perGame&&by==='shots'?pg(r.shots,r):perGame&&by==='saves'?pg(r.saves,r):by==='saves'?r.saves:by==='shots_pg'?pg(r.shots,r):by==='saves_pg'?pg(r.saves,r):r.shots;
 const decOf=by=>by==='sv'?1:by==='gsax'||(perGame&&(by==='shots'||by==='saves'))?2:0,dec=decOf(metric),fmtVal=(r,by=metric)=>{const v=val(r,by);return v==null?'—':(by==='gsax'&&v>0?'+':'')+f(v,decOf(by))+(by==='sv'?'%':'')};
 const noXg=metric==='gsax'&&!data.hasXg;
 {const go=$('#goalieMetric option[value="gsax"]');if(go)go.textContent=data.hasXg?'GSAx':'GSAx (medlem)';}
 const ranked=(id,by=metric)=>rows.filter(r=>r.zone===id&&r.shots>=min&&(by!=='gsax'||gsax(r)!=null)).sort((a,b)=>(val(b,by)??-1e9)-(val(a,by)??-1e9)||savePct(b)-savePct(a)||b.shots-a.shots||a.player_name.localeCompare(b.player_name,'sv'));
 const league=id=>{const a=leagueRows.filter(r=>r.zone===id);return {shots:a.reduce((s,r)=>s+r.shots,0),saves:a.reduce((s,r)=>s+r.saves,0)}};
 $('#goalieCoverage').textContent=noXg?'GSAx per zon är för medlemmar (Andra kedjan och uppåt).':`${st.league}${team==='all'?'':' · '+team}${five?' · 5v5':' · alla spelformer'} · säsongen 26/27`;
 $('#goalieNote').textContent=(metric==='gsax'?'GSAx = förväntade mål emot (xGA, vår xG-modell) minus insläppta mål i zonen. Plus = räddat mer än förväntat. Tom bur räknas inte. ':'')+(five?'Räddnings% = räddningar / skott på mål vid 5v5.':'Räddnings% = totala räddningar / totala skott på mål (alla spelformer).')+' Varje skott kopplas till målvakten som stod i mål vid skottillfället. Lagfiltret visar endast lagets målvakter medan ligasnittet ligger kvar som jämförelse.';
 const gz=[];
 drawRink('#goalieRink',([id,label,path,x,y])=>{const list=ranked(id),r=selected==='all'?list[0]:rows.find(r=>r.zone===id&&r.goalie_key===selected),avg=league(id);let labels;
  gz.push({id,path,x,y,r:r&&r.shots>=min&&!noXg&&val(r)!=null?r:null,value:r?fmtVal(r):null});
  if(r&&r.shots>=min)labels=zoneLabels({r,x,y:y-8,name:r.player_name.split(' ').at(-1),value:fmtVal(r),metricLabel:metric==='gsax'?'GSAX':metric==='sv'?'RÄDDN. %':metric==='shots'?(perGame?'SKOTT EMOT/MATCH':'SKOTT EMOT'):(perGame?'RÄDDN./MATCH':'RÄDDNINGAR'),avg:`Ligan ${f(savePct(avg),1)} %`,small:r.shots<5});
  else if(noXg)labels=`<text class="goalie-empty" x="${x}" y="${y+6}" text-anchor="middle">GSAX · MEDLEM</text>`;
  else labels=`<text class="goalie-empty" x="${x}" y="${y}" text-anchor="middle">${r||rows.some(q=>q.zone===id)?'För få skott':'Inget underlag'}</text><text class="zone-team" x="${x}" y="${y+19}" text-anchor="middle">${r?r.shots+' skott · minst '+min:'Minst '+min+' skott krävs'}</text>`;
  return {path:`<path class="zone" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(label)}" data-goaliezone="${id}" d="${path}"/>`,labels};
 });
 $('#goalieRink .rink-end-label').textContent='SKOTT MOT MÅLVAKTEN';
 // Underlag för KOPIERA-grafiken (samma stil som Vem äger zonen?).
 {const gk=selected==='all'?null:(data.goalies||[]).find(g=>g.key===selected),mLabel=metric==='gsax'?'GSAX':metric==='sv'?'RÄDDNINGS %':metric==='shots'?(perGame?'SKOTT EMOT/MATCH':'SKOTT EMOT'):(perGame?'RÄDDNINGAR/MATCH':'RÄDDNINGAR'),lg=st.league==='HA'?'HOCKEYALLSVENSKAN':'SHL';
  window.EH_GK_SPEC=()=>({rows:gz,longValue:metric==='sv',names:!gk,zoneLogos:!gk&&team==='all',logoTeam:gk?gk.team:team!=='all'?team:null,
   head:gk?gk.name:team!=='all'?team:'VEM STÄNGER ZONEN?',sub:[mLabel,gk?gk.team.toUpperCase():team!=='all'?'':lg,five?'5V5':'2026/27'].filter(Boolean).join(' · '),total:''});}
 function details(id){
  const sortBy=(st.goaliesortMetric===metric&&st.goaliesort)||(metric==='gsax'&&data.hasXg?'gsax':'sv'),list=ranked(id,sortBy),avg=league(id),all=rows.filter(r=>r.zone===id),rest=all.filter(r=>r.shots<min).sort((a,b)=>val(b,sortBy)-val(a,sortBy)||savePct(b)-savePct(a)||b.shots-a.shots);
  $('#goalieDetail').innerHTML=`<div class="goalie-detail-heading"><div class="goalie-detail-top"><span class="eyebrow">MÅLVAKTER I ZONEN</span><label>Sortera <select id="goalieSort" aria-label="Sortera målvakterna i zonen"><option value="sv">Räddn. %</option><option value="shots">Skott emot</option><option value="saves">Räddningar</option>${data.hasXg?'<option value="gsax">GSAx</option>':''}</select></label></div><h3>${Z.find(z=>z[0]===id)[1]}</h3><p>Ligasnitt <strong>${f(savePct(avg),1)} %</strong> · ${avg.saves} räddningar på ${avg.shots} skott</p></div><div class="goalie-list-head"><span>Målvakt</span><span>${sortBy==='gsax'?'xGA / insl.':'Räddn. / skott'}</span><span>${sortBy==='gsax'?'GSAx':'Räddn. %'}</span></div><div class="goalie-ranking">${list.map((r,i)=>`<div class="goalie-rank-row${r.goalie_key===selected?' chosen':''}"><span class="gk-identity"><span class="gk-rank">${i+1}</span>${logo(r.team)?`<img src="${logo(r.team)}" alt="">`:''}<span><a class="gk-profile" href="${profileUrl(r.player_name,r.team,r.league)}" target="_top"><b>${esc(r.player_name)}</b></a><small>${esc(r.team)}${r.shots<5?' · litet underlag':''}</small></span></span>${sortBy==='gsax'?`<span>${f(r.xga,1)} / ${r.xg_ga}</span><strong>${fmtVal(r,'gsax')}</strong>`:`<span>${r.saves} / ${r.shots}</span><strong>${f(savePct(r),1)}<small>%</small></strong>`}</div>`).join('')||'<p class="gk-empty">Ingen når minimikravet. Välj färre skott för att visa ett mindre underlag.</p>'}${rest.length?`<details class="gk-rest"><summary>${rest.length} målvakter under minimikravet</summary>${rest.map(r=>`<p>${esc(r.player_name)} · ${r.saves}/${r.shots} · ${f(savePct(r),1)} %</p>`).join('')}</details>`:''}</div><p class="coverage">Sorterat på ${sortBy==='gsax'?'GSAx':sortBy==='sv'?'räddningsprocent':sortBy==='saves'?'räddningar':'skott emot'}. Vid lika värde: ${sortBy==='sv'?'flest skott':'räddningsprocent, sedan flest skott'}. Ligasnittet omfattar hela ligans underlag.</p>`;
  $('#goalieSort').value=sortBy;$('#goalieSort').onchange=e=>{st.goaliesort=e.target.value;st.goaliesortMetric=metric;details(id)};
 }
 $('#goalieRink').querySelectorAll('[data-goaliezone]').forEach(el=>wire(el,()=>{$('#goalieRink').dataset.active=el.dataset.goaliezone;details(el.dataset.goaliezone)}));
 const active=$('#goalieRink').dataset.active||'slot',el=$('#goalieRink').querySelector(`[data-goaliezone="${active}"]`);if(el){el.classList.add('selected');el.setAttribute('aria-pressed','true');details(active)}
}
