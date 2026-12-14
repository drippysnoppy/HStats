"""Sajtens HA-spindel (player radar) för en spelare, ritad med samma kod/stil som scripts/assets/player-radars/ha.html."""
import json, re, sys
from playwright.sync_api import sync_playwright
TPL = open('/home/claude/shl-analytics-hub/scripts/assets/player-radars/ha.html', encoding='utf-8').read()
FONTS = re.search(r'<style id="eh-export-fonts">(.*?)</style>', TPL, re.S).group(1)
def render(p, team_color, avg_toi, out, updated):
    first, last = p['name'].split(' ', 1)
    html = f'''<html><head><style>{FONTS}
body{{margin:0;background:#141718}}
.poster{{--paper:#141718;--ink:#f3f1ec;--sub:#a8aeac;--grid:#353b3a;--red:{team_color};position:relative;overflow:hidden;width:736px;box-sizing:border-box;background:var(--paper);color:var(--ink);border-radius:5px;padding:16px 32px 12px;font-family:'DM Sans',sans-serif}}
.poster:before{{content:'';position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--red)}}
.mast{{display:flex;justify-content:space-between;align-items:center;font-size:10px;letter-spacing:2px;color:var(--sub);padding-bottom:10px;border-bottom:1px solid var(--grid)}}
.brand{{font-family:'Barlow Condensed',sans-serif;font-size:34px;font-weight:700;letter-spacing:1.1px;color:#d8b66b}}
.given{{font-size:23px;letter-spacing:3px;text-transform:uppercase;color:var(--sub);margin-top:12px}}
h2{{font-family:'Barlow Condensed',sans-serif;font-size:88px;line-height:.95;font-weight:600;letter-spacing:-1px;margin:5px 0 7px;text-transform:uppercase}}
.team{{font-size:17px;font-weight:500;color:var(--sub);line-height:1.5}}
.rubric{{margin-top:4px;font-size:13px;letter-spacing:1.7px;color:var(--ink)}}
svg{{display:block;width:100%;overflow:visible;margin-top:-2px}}
.legend{{display:flex;gap:22px;justify-content:center;font-size:15px;color:var(--ink);font-weight:500}}
.key{{display:inline-block;width:22px;border-top:2px solid var(--red);vertical-align:middle;margin-right:7px}}.key.median{{border-top:2px dashed var(--sub)}}
.notes{{text-align:center;font-size:15px;font-weight:600;color:#dce4ef;margin-top:7px}}
footer{{margin-top:9px;padding-top:9px;border-top:1px solid var(--grid);display:flex;justify-content:space-between;font-size:10px;letter-spacing:.6px;color:var(--sub)}}
footer>span:first-child{{font-family:'Barlow Condensed',sans-serif;font-size:20px;letter-spacing:1.1px;color:#d8b66b}}
</style></head><body><article class="poster">
<div class="mast"><span class="brand">EXPECTEDHOCKEY</span><span>PLAYER PROFILE · 2026/27</span></div>
<div class="given">{first}</div><h2>{last}</h2><div class="team">{p['team']} &nbsp; / &nbsp; Forward &nbsp; / &nbsp; #{p['jersey']}</div>
<div class="rubric">HOCKEYALLSVENSKAN 2026/2027 · {avg_toi} AVG TOI</div>
<svg class="radar"></svg>
<div class="legend"><span><i class="key"></i>{p['name']}</span><span><i class="key median"></i>Median</span></div>
<div class="notes">5v5 per 60 min · Percentiles · Min. 80 min · positional median</div>
<footer><span>EXPECTEDHOCKEY.SE</span><span>UPDATED {updated}</span></footer></article>
<script>
const ds={json.dumps([dict(label=m['label'], pct=m['value']) for m in p['metrics']])};
const svg=document.querySelector('svg'),ns='http://www.w3.org/2000/svg';
let w=svg.clientWidth,r=(w-174)/2,h=2*r+88,cx=w/2,cy=h/2;svg.setAttribute('viewBox',`0 0 ${{w}} ${{h}}`);svg.style.height=h+'px';
function e(tag,attrs,text,parent=svg){{let el=document.createElementNS(ns,tag);for(let[k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;parent.append(el);return el}}
let defs=e('defs',{{}}),grad=e('linearGradient',{{id:'f',x1:'0%',y1:'0%',x2:'80%',y2:'100%'}},null,defs);e('stop',{{offset:'0%','stop-color':'{team_color}','stop-opacity':'.35'}},null,grad);e('stop',{{offset:'100%','stop-color':'{team_color}','stop-opacity':'.06'}},null,grad);
function pt(i,s){{let a=2*Math.PI*i/ds.length-Math.PI/2;return[cx+Math.cos(a)*r*s,cy+Math.sin(a)*r*s]}}
for(let s of [.2,.4,.6,.8,1])e('circle',{{cx,cy,r:r*s,fill:'none',stroke:'#353b3a','stroke-width':s===1?1.2:.7}});
ds.forEach((d,i)=>{{let p=pt(i,1);e('line',{{x1:cx,y1:cy,x2:p[0],y2:p[1],stroke:'#353b3a','stroke-width':.7}})}});
e('polygon',{{points:ds.map((d,i)=>pt(i,.5).join(',')).join(' '),fill:'none',stroke:'#a8aeac','stroke-opacity':.95,'stroke-width':2,'stroke-dasharray':'7 5'}});
e('path',{{d:ds.map((d,i)=>(i?'L':'M')+pt(i,d.pct/100).join(',')).join(' ')+' Z',fill:'url(#f)',stroke:'{team_color}','stroke-width':2.4,'stroke-linejoin':'round'}});
ds.forEach((d,i)=>{{let a=2*Math.PI*i/ds.length-Math.PI/2,l=[cx+Math.cos(a)*(r+18),cy+Math.sin(a)*(r+22)];
 let label=e('text',{{x:l[0],y:l[1]+4,'text-anchor':Math.abs(Math.cos(a))<.05?'middle':Math.cos(a)>0?'start':'end',fill:'#f3f1ec','font-size':15,'font-family':'DM Sans, sans-serif','font-weight':500}});
 let words=d.label.split(' ');if(words.length>1&&d.label!=='Corsi %'){{let cut=words.length===3?2:1;e('tspan',{{x:l[0],dy:'-4'}},words.slice(0,cut).join(' '),label);e('tspan',{{x:l[0],dy:'14'}},words.slice(cut).join(' '),label)}}else label.textContent=d.label;
 let p=pt(i,d.pct/100);e('circle',{{cx:p[0],cy:p[1],r:3.4,fill:'#141718',stroke:'{team_color}','stroke-width':1.8}})}});
</script></body></html>'''
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 736, 'height': 1000}, device_scale_factor=3)
        pg.set_content(html); pg.wait_for_timeout(500); pg.locator('article').screenshot(path=out); b.close()
if __name__ == '__main__':
    p = json.load(open(sys.argv[1])); render(p, sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5])
