"""Agentix ink drawings: one thread, from tangle to something finished. Everything is generated here."""
import math,random
INK='#2b2a33';R=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def smooth(P,closed=False,t=.5):
    n=len(P);g=(lambda i:P[i%n]) if closed else (lambda i:P[max(0,min(n-1,i))]);d=f'M{R(P[0][0])} {R(P[0][1])}'
    for i in range(n if closed else n-1):
        a,b,c,e=g(i-1),g(i),g(i+1),g(i+2);k=t/3
        d+=f'C{R(b[0]+(c[0]-a[0])*k)} {R(b[1]+(c[1]-a[1])*k)} {R(c[0]-(e[0]-b[0])*k)} {R(c[1]-(e[1]-b[1])*k)} {R(c[0])} {R(c[1])}'
    return d+('Z' if closed else '')
T=1.0
def line(P,w=3,c=INK,closed=False,fill='none',op=1,t=T):
    return f'<path d="{smooth(P,closed,t)}" fill="{fill}" stroke="{c}" stroke-width="{w}"'+(f' opacity="{op}"' if op!=1 else '')+'/>'
def wash(P,fill,op=1,t=T,dx=5,dy=4):
    "colour laid slightly off the ink, like print"
    return f'<path d="{smooth([(x+dx,y+dy) for x,y in P],True,t)}" fill="{fill}" stroke="none"'+(f' opacity="{op}"' if op!=1 else '')+'/>'
def shape(P,fill,w=3,t=T,dx=5,dy=4): return wash(P,fill,1,t,dx,dy)+line(P,w,closed=True,t=t)
def tangle(cx,cy,rx,ry,loops,seed,end=None,start=None):
    r=random.Random(seed);P=[] if not start else list(start);a=r.random()*6
    for i in range(loops*5):
        k=i/5;a+=2*math.pi/5*(1+.16*math.sin(k*1.7));ox=cx+rx*.46*math.sin(k*2.399+seed);oy=cy+ry*.46*math.cos(k*1.9+seed*2);q=.34+.24*abs(math.sin(k*1.31+seed))
        P.append((ox+rx*q*math.cos(a)*r.uniform(.9,1.1),oy+ry*q*1.05*math.sin(a)*r.uniform(.9,1.1)))
    return P+(end or [])
def text(*_): return ''  # handwriting was dropped; labels use the heading font
def svg(w,h,body,title=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" stroke-linecap="round" stroke-linejoin="round">{body}</svg>'
def rays(cx,cy,r0,r1,a0,a1,n,c='#eeb027',w=4):
    return ''.join(f'<path d="M{R(cx+r0*math.cos(a))} {R(cy+r0*math.sin(a))}L{R(cx+r1*math.cos(a))} {R(cy+r1*math.sin(a))}" stroke="{c}" stroke-width="{w}" fill="none"/>' for a in [math.radians(a0+(a1-a0)*i/(n-1)) for i in range(n)])
