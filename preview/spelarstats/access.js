/* Freemium lock: table + zone leaders by goals are free; the rest needs Second line (39 kr).
   The React shell posts {type:'eh-access', level:'free'|'basic'|'premium'}; locked until then. */
(function(){
  var root=document.documentElement;
  var embed=new URLSearchParams(location.search).get('embed');
  if(embed){return;} // embeds are gated by the shell's own paywall
  root.classList.add('eh-locked');
  function ask(){parent.postMessage({type:'eh-paywall'},location.origin)}
  function locked(){return root.classList.contains('eh-locked')}
  window.addEventListener('message',function(e){
    if(e.origin!==location.origin||!e.data||e.data.type!=='eh-access')return;
    root.classList.toggle('eh-locked',e.data.level==='free');
    root.classList.toggle('eh-admin',e.data.admin===true);
    window.dispatchEvent(new CustomEvent('eh-access-change'));
  });
  document.addEventListener('click',function(e){
    if(!locked())return;
    var t=e.target;
    if(t.closest&&(t.closest('[data-group="metric"] button:not([data-value="goals"])')||t.closest('.eh-lock-area')||t.closest('.eh-lock-cta'))){
      e.preventDefault();e.stopImmediatePropagation();ask();
    }
  },true);
  function mark(){
    var grid=document.querySelector('.rinkgrid');if(!grid)return;
    var team=grid.children[1];if(team)team.classList.add('eh-lock-area','eh-team-zones');
    var n=grid.nextElementSibling;
    while(n){if(n.tagName==='SECTION'||n.classList.contains('panel')||n.tagName==='DIV')if(!n.matches('footer,.eh-lock-cta'))n.classList.add('eh-lock-area');n=n.nextElementSibling}
    if(!document.querySelector('.eh-lock-cta')){
      var c=document.createElement('section');c.className='eh-lock-cta';c.setAttribute('aria-label','Medlemskap');
      c.innerHTML='<div class="eh-lock-heading"><b>🔒 LÅS UPP RESTEN AV SPELARSTATS</b><span>Välj medlemskap och få mer av ExpectedHockey.</span></div><div class="eh-plan-grid"><button type="button" class="eh-plan-card"><span>ANDRA KEDJAN</span><strong>39 <small>kr/mån</small></strong><em>✓ Allt i SpelarStats<br>✓ Alla matchrapporter<br>✓ Lagdata och lagens xG<br>✓ Alla spelarkort</em><b>VÄLJ ANDRA KEDJAN →</b></button><button type="button" class="eh-plan-card eh-plan-featured"><span>FÖRSTA KEDJAN</span><strong>99 <small>kr/mån</small></strong><em>✓ Allt i Andra kedjan<br>✓ Realtids-xG i Live Hub<br>✓ Full xG-analys efter matchen<br>✓ Spelare, kedjor och backpar</em><b>VÄLJ FÖRSTA KEDJAN →</b></button></div>';
      // Place the offer immediately before the first locked section.
      // The desktop grid assigns it a full-width row at that boundary.
      if(team)grid.insertBefore(c,team);else grid.insertAdjacentElement('afterend',c);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mark);else mark();
})();
