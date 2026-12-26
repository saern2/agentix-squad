import re
from kit import DEFS
for n,w,h in(('strip',1200,190),('years',724,284)):
    s=open(n+'.svg').read();b=re.search(r'<svg[^>]*>(.*)</svg>',s,re.S)[1]
    b=re.sub(r'<path [^>]*stroke-width="\.5" transform=[^>]*/>','',b)
    if n=='years':b+=''.join(f'<text x="12" y="{y}" font-family="N" font-size="25" stroke="none" fill="#17303c">{t}</text>' for t,y in(('The first site took a year',26),('The second took a day',232)))
    for a,c in{'#2b2a33':'#33302f','#f7c955':'#f3cd80','#ee9877':'#e3a78f','#86b3a3':'#a8bba2','#a9cbd6':'#b4c8ce','#eeb027':'#d99a3c'}.items():b=b.replace(a,c)
    open(n+'.html','w').write(f'<style>@font-face{{font-family:N;src:url(../../../app/fonts/newsreader.woff2)}}</style><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -6 {w} {h+12}" width="{w}" height="{h+12}" stroke-linecap="round" stroke-linejoin="round" style="display:block">{DEFS}<g filter="url(#pen)">{b}</g></svg>')
