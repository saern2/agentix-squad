"""One hand, one world: pencil and watercolour on warm paper. Grey weight on the left, light on the right."""
from ink import *
import numpy as np
PAPER='#fcf6eb';INK='#33302f'
def rgba(c,a): return f'fill="{c}" fill-opacity="{a}"'
DEFS='''<defs>
<filter id="pen" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="8" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 2.25" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>
<filter id="wash" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="26" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".008 .012" numOctaves="4" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.4 -.35" result="m"/><feComposite in="b" in2="m" operator="in" result="c"/><feMerge><feMergeNode in="c"/></feMerge></filter>
<filter id="tint" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="4" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 .22" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>
<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="34"/></filter>
<filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="2"/><feColorMatrix type="matrix" values="0 0 0 0 .32 0 0 0 0 .25 0 0 0 0 .18 0 0 0 1.1 -.47"/></filter>
<filter id="fibre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="5" seed="12"/><feColorMatrix type="matrix" values="0 0 0 0 .45 0 0 0 0 .33 0 0 0 0 .2 0 0 0 .8 -.36"/></filter>
</defs>'''
def g(f,b,op=1): return f'<g filter="url(#{f})" opacity="{op}">{b}</g>'
def blob(P,c,a=1): return f'<path d="{smooth(P,True,.9)}" {rgba(c,a)}/>'
def ell(x,y,rx,ry,c,a=1): return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" {rgba(c,a)}/>'
def st(pts,w=1,c=INK,a=1): return f'<path d="M'+'L'.join(f'{R(x)} {R(y)}' for x,y in pts)+f'" fill="none" stroke="{c}" stroke-width="{w}" stroke-opacity="{a}"/>'
def cur(P,w=2.4,c=INK,a=1): return f'<path d="{smooth(P,False,.9)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-opacity="{a}"/>'
def dots(rng,n,test,box,c=INK,r0=.45,r1=.95):
    b='';k=0
    while k<n:
        x=rng.uniform(box[0],box[2]);y=rng.uniform(box[1],box[3]);p=test(x,y);k+=1
        if rng.random()<p: b+=f'M{x:.1f} {y:.1f}h.01'
    return f'<path d="{b}" stroke="{c}" stroke-width="{r0+r1:.1f}" stroke-opacity=".5" fill="none"/>'
def ridge(x0,x1,peaks,base,seed,rough=6,step=7):
    r=np.random.default_rng(seed);xs=np.arange(x0,x1+step,step);y=np.full(xs.shape,float(base))
    for px,py,wl,wr in peaks:
        d=np.where(xs<px,(px-xs)/wl,(xs-px)/wr);h=(base-py)*np.clip(1-d,0,1)**1.12;y=np.minimum(y,base-h)
    for f,a in((60,1.),(27,.6),(12,.4)):
        n=r.normal(size=int((x1-x0)/f)+3);y+=np.interp((xs-x0)/f,np.arange(n.size),n)*rough*a
    return list(zip(xs.tolist(),y.tolist()))
def land(P,bottom,c,a=1): return f'<path d="M{P[0][0]} {bottom}L'+'L'.join(f'{R(x)} {R(y)}' for x,y in P)+f'L{P[-1][0]} {bottom}Z" {rgba(c,a)}/>'
def grass(rng,x,y,n=9,h=16,c='#5f6b45'):
    b=''
    for i in range(n):
        dx=rng.uniform(-9,9);hh=h*rng.uniform(.5,1.15);l=rng.uniform(-7,7);b+=f'M{R(x+dx)} {R(y+rng.uniform(-1,2))}q{R(l*.2)} {R(-hh*.6)} {R(l)} {R(-hh)}'
    return f'<path d="{b}" stroke="{c}" stroke-width="1.3" fill="none" stroke-opacity=".85"/>'
def flower(rng,x,y,h=26,c='#eeb84a'):
    l=rng.uniform(-6,6);hx,hy=x+l,y-h;b=f'<path d="M{R(x)} {R(y)}q{R(l*.1)} {R(-h*.6)} {R(l)} {R(-h)}M{R(x+l*.3)} {R(y-h*.45)}q5 -2 8 -8" stroke="#66734a" stroke-width="1.4" fill="none"/>'
    for i in range(6):
        a=i*math.pi/3+rng.random();b+=f'<ellipse cx="{R(hx+3.6*math.cos(a))}" cy="{R(hy+3.6*math.sin(a))}" rx="2.9" ry="1.9" transform="rotate({R(math.degrees(a))} {R(hx+3.6*math.cos(a))} {R(hy+3.6*math.sin(a))})" fill="{c}" stroke="{INK}" stroke-width=".6"/>'
    return b+f'<circle cx="{R(hx)}" cy="{R(hy)}" r="1.9" fill="#9a5b2c"/>'
def tree(rng,x,y,h,c='#66745a'):
    b='';w=h*.21;p='';n=int(h*2.2)
    for i in range(n):
        t=(i+rng.random())/n;yy=y-h*.08-h*.92*(1-t);half=w*t**.85*rng.uniform(.75,1.08);s=rng.choice((-1,1));p+=f'M{R(x)} {R(yy)}q{R(s*half*.5)} {R(h*.02)} {R(s*half)} {R(h*rng.uniform(.045,.075))}'
    return f'<path d="M{x} {y-h}L{x-w*.86} {y-h*.06}H{x+w*.86}Z" fill="{c}" fill-opacity=".5" filter="url(#soft)"/><path d="{p}" stroke="#3f4a3c" stroke-width="1.15" stroke-opacity=".75" fill="none"/>'+st([(x,y),(x,y-h*.97)],1.3,a=.8)
def label(s,x,y,size=25,c='#2b3a42',anchor='start'): return f'<text x="{x}" y="{y}" font-family="N" font-size="{size}" letter-spacing="-.2" fill="{c}" text-anchor="{anchor}">{s}</text>'
def walker(x,y,h,face=1,tint='#5a6a72',arms=((.2,-.1),(-.1,0)),stride=.09,seed=1,night=False,**_):
    "a person at a distance: natural proportions, no outline, no face"
    D='#2c3337';X=lambda v:x+face*v*h;Y=lambda v:y-v*h;b=''
    for s in(stride*1.25,-stride*1.25):b+=f'<path d="M{R(X(s*.15))} {R(Y(.46))}L{R(X(s*.75))} {R(Y(.23))}L{R(X(s-(.03 if s<0 else 0)))} {R(Y(.015))}l{R(face*h*.045)} 0" fill="none" stroke="{D}" stroke-width="{R(h*.062)}"/>'
    hx,hy=arms[0];reach=hx>.25
    b+=f'<path d="M{R(X(-.075))} {R(Y(.80))}Q{R(X(-.17))} {R(Y(.78))} {R(X(-.165))} {R(Y(.60))}L{R(X(-.06))} {R(Y(.56))}Z" fill="#8a6a4c"/>'
    b+=f'<path d="M{R(X(-.07))} {R(Y(.82))}Q{R(X(.0))} {R(Y(.86))} {R(X(.075))} {R(Y(.81))}L{R(X(.105))} {R(Y(.42))}Q{R(X(0))} {R(Y(.38))} {R(X(-.095))} {R(Y(.42))}Z" fill="{tint}"/>'
    e=(X(.30),Y(.62-hy*.55)) if reach else (X(.13),Y(.50))
    b+=f'<path d="M{R(X(.045))} {R(Y(.77))}L{R(X(.12 if reach else .1))} {R(Y(.63))}L{R(e[0])} {R(e[1])}" fill="none" stroke="{tint}" stroke-width="{R(h*.06)}"/><circle cx="{R(e[0])}" cy="{R(e[1])}" r="{R(h*.026)}" fill="#b98a66"/>'
    b+=f'<path d="M{R(X(.0))} {R(Y(.82))}V{R(Y(.88))}" stroke="#a87c5b" stroke-width="{R(h*.05)}"/><ellipse cx="{R(X(.02))}" cy="{R(Y(.92))}" rx="{R(h*.056)}" ry="{R(h*.068)}" fill="#b98a66"/><path d="M{R(X(.07))} {R(Y(.955))}Q{R(X(.02))} {R(Y(1.01))} {R(X(-.035))} {R(Y(.965))}Q{R(X(-.055))} {R(Y(.90))} {R(X(-.025))} {R(Y(.875))}Q{R(X(.0))} {R(Y(.94))} {R(X(.07))} {R(Y(.955))}Z" fill="#2d2927"/>'
    return b
def birds(x,y,s=1): return ''.join(f'<path d="M{x+a*s} {y+b*s}q{5*s} {-6*s} {9*s} 0q{5*s} {-6*s} {10*s} {-1*s}" fill="none" stroke="{INK}" stroke-width="1.6"/>' for a,b in((0,0),(34,-15),(58,8)))
_n=[0]
def figure(x,y,h,face=1,tint='#cfd6d6',arms=((.3,-.42),(-.2,-.36)),stride=.09,seat=False,seed=1,tilt=0,eyes=True,night=False):
    """Round head, plain tunic, thin legs. (x,y)=feet. arms: hand positions relative to shoulder centre, in h units, facing-aware."""
    rng=random.Random(seed);r=h*.135;hipy=y-h*.33;sh=y-h*.68;hx,hy=x+face*h*(.02+tilt),y-h*.86
    b='';L=lambda v:x+face*v*h
    def limb(P,w): return cur(P,w,INK)
    if not seat:
        for s,back in((stride,0),(-stride,1)):
            kx=L(s*.55+ .015);b+=limb([(L(s*.25),hipy-4),(kx,y-h*.17),(L(s),y-3)],h*.019)+f'<path d="M{R(L(s)-face*h*.012)} {R(y-4)}q{R(face*h*.03)} {R(-h*.022)} {R(face*h*.07)} {R(h*.006)}q0 {R(h*.012)} {R(-face*h*.03)} {R(h*.01)}z" fill="{INK}"/>'
    def arm(hd,w,shade):
        sx,sy=x+face*h*(.055 if hd[0]>0 else -.055),sh+h*.035;ex,ey=x+face*hd[0]*h,sh+hd[1]*h+h*.4
        mx,my=(sx+ex)/2-face*h*.012,(sy+ey)/2+h*.045;P=[(sx,sy),(mx,my),(ex,ey)];d=smooth(P,False,.9)
        return f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{w+4.2}"/><path d="{d}" fill="none" stroke="#fbf5ea" stroke-width="{w}"/><path d="{d}" fill="none" stroke="{tint}" stroke-width="{w}" stroke-opacity="{shade}"/>'+f'<circle cx="{R(ex)}" cy="{R(ey)}" r="{R(h*.022)}" fill="#fbf5ea" stroke="{INK}" stroke-width="2"/>'
    b+=arm(arms[1],h*.048,.95)
    # tunic
    T=[(x-h*.045,sh-h*.012),(x-h*.095,sh+h*.05),(x-h*.105,sh+h*.2),(x-h*.135,hipy+h*.02),(x,hipy+h*.045),(x+h*.135,hipy+h*.02),(x+h*.105,sh+h*.2),(x+h*.095,sh+h*.05),(x+h*.045,sh-h*.012)]
    if seat: # knees drawn up, hugged
        kx=lambda v:x+face*v*h
        T=[(x-h*.045,sh-h*.012),(kx(-.1),sh+h*.06),(kx(-.15),sh+h*.24),(kx(-.17),y-h*.06),(kx(-.13),y),(kx(.12),y),(kx(.17),y-h*.05),(kx(.12),sh+h*.2),(x+h*.075,sh+h*.05),(x+h*.045,sh-h*.012)]
    d=smooth(T,True,.75);_n[0]+=1;i=f'c{_n[0]}'
    b+=f'<clipPath id="{i}"><path d="{d}"/></clipPath><path d="{d}" fill="#fdf8ee"/><path d="{d}" fill="{tint}" fill-opacity=".8" filter="url(#tint)"/>'
    x0,x1=x-h*.18,x+h*.18
    b+=f'<g clip-path="url(#{i})">'+dots(rng,int(h*7),lambda a,c:max(0,min(1,(.62-(face*(a-x)/h+.17)/.34)))**1.2,(x0,sh-4,x1,y),r1=.7)+''.join(cur([(x+q*h,hipy+h*.05),(x+q*h*.8,hipy-h*.07),(x+q*h*.72,sh+h*.16)],1.1,a=.45) for q in(-.07,.03,.08))+'</g>'
    b+=f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="2.6"/>'
    if seat:
        kx=lambda v:x+face*v*h
        leg=[(kx(-.06),y-h*.02),(kx(.1),y-h*.3),(kx(.19),y-h*.27),(kx(.2),y-h*.04)];dl=smooth(leg,False,.85)
        b+=f'<path d="{dl}" fill="none" stroke="{INK}" stroke-width="{h*.095+4.4}"/><path d="{dl}" fill="none" stroke="#fbf5ea" stroke-width="{h*.095}"/><path d="{dl}" fill="none" stroke="{tint}" stroke-opacity=".8" stroke-width="{h*.095}"/>'+f'<path d="M{R(kx(.15))} {R(y-3)}q{R(face*h*.05)} {R(-h*.045)} {R(face*h*.13)} {R(h*.008)}z" fill="{INK}"/>'
    b+=arm(arms[0],h*.05,.8)
    # neck, head
    b+=f'<path d="M{R(x-h*.016)} {R(sh)}L{R(hx-h*.016)} {R(hy+r*.9)}M{R(x+h*.016)} {R(sh)}L{R(hx+h*.016)} {R(hy+r*.9)}" stroke="{INK}" stroke-width="2.4"/>'
    b+=f'<radialGradient id="h{i}" cx="{.5+.2*face}" cy=".32" r=".8"><stop offset="0" stop-color="#fffdf6"/><stop offset=".55" stop-color="#f3e8d6"/><stop offset="1" stop-color="#c6b9a8"/></radialGradient><circle cx="{R(hx)}" cy="{R(hy)}" r="{R(r)}" fill="url(#h{i})" stroke="{INK}" stroke-width="2.6"/>'
    b+=dots(rng,int(r*r*2.6),lambda a,c:0 if (a-hx)**2+(c-hy)**2>(r*.95)**2 else max(0,min(1,.42-face*(a-hx)/r*.45+(c-hy)/r*.28))**1.6,(hx-r,hy-r,hx+r,hy+r),r1=.6)
    if eyes: b+=cur([(hx+face*r*.2,hy+r*.12),(hx+face*r*.34,hy+r*.2),(hx+face*r*.48,hy+r*.12)],2)+cur([(hx+face*r*.68,hy+r*.12),(hx+face*r*.79,hy+r*.19),(hx+face*r*.9,hy+r*.11)],2)
    return b
def hand(x,y,h,hd,face=1): sh=y-h*.68;return (x+face*hd[0]*h,sh+hd[1]*h+h*.4)
def tang(cx,cy,rx,ry,n,seed,root=None,end=None,w=1.25):
    "scribble, darker at the heart, with stray outer loops"
    b=cur(tangle(cx,cy,rx,ry,n,seed,end=end),w,a=.9)+cur(tangle(cx,cy,rx*.72,ry*.72,int(n*.55),seed+5),w*.85,a=.75)+cur(tangle(cx,cy,rx*1.25,ry*1.2,max(4,n//7),seed+9),w*.75,a=.5)
    if root:
        r=random.Random(seed);hx,hy,hr=root
        for i in range(11):
            a=math.radians(-150+i*12);b+=cur([(hx+hr*math.cos(a),hy+hr*math.sin(a)),(hx+hr*1.5*math.cos(a)+r.uniform(-6,6),hy-hr*1.75+r.uniform(-6,6)),(cx+rx*.5*math.cos(a+r.uniform(-.4,.4)),cy+ry*.55)],w,a=.85)
    return ell(cx,cy,rx*.62,ry*.62,'#4a4646',.20).replace('/>',' filter="url(#soft)"/>')+b
def shadow(x,y,w,c='#5b4a3a',a=.35): return ell(x,y,w,w*.13,c,a).replace('/>',' filter="url(#soft)"/>')
def route(C,stones=0,seed=1,c='#f3dfb8',edge=.55):
    "C: (x,y,halfwidth). Returns a tapering path with worn edges and stepping stones."
    n=len(C);xs=np.array(C,float);t=np.linspace(0,n-1,n*22);f=lambda k:_cr(xs[:,k],t);X,Y,W=f(0),f(1),np.maximum(f(2),.6)
    Lp=list(zip((X-W).tolist(),Y.tolist()));Rp=list(zip((X+W).tolist(),Y.tolist()));d='M'+'L'.join(f'{R(a)} {R(b)}' for a,b in Lp+Rp[::-1])+'Z'
    b=f'<path d="{d}" fill="{c}" fill-opacity=".92" filter="url(#tint)"/><path d="{d}" fill="#fff3d2" fill-opacity=".4"/>'+st(Lp,1.3,a=edge)+st(Rp,1.3,a=edge)
    if stones:
        k=0;s=6
        idx=[];pos=0
        while pos<len(X)-6: idx.append(int(pos));pos+=max(3.2,W[int(pos)]*.17)
        for q,i in enumerate(idx[:stones]):
            w=W[i]*.62;b+=f'<ellipse cx="{R(X[i]+W[i]*.16*(-1)**q)}" cy="{R(Y[i])}" rx="{R(w)}" ry="{R(w*.3)}" fill="#fff8e6" stroke="{INK}" stroke-width="{R(min(1.8,.5+w*.03))}" stroke-opacity=".75"/>'
    return b
def _cr(v,t):
    i=np.clip(t.astype(int),0,len(v)-2);u=t-i;p=lambda k:v[np.clip(k,0,len(v)-1)]
    a,b,c,d=p(i-1),p(i),p(i+1),p(i+2);return .5*((2*b)+(c-a)*u+(2*a-5*b+4*c-d)*u**2+(3*b-a-3*c+d)*u**3)
def massif(P,peak,bottom,seed,lit='#f6d9a4',cold='#a7b8bd',snow=.24,n=900):
    "mountain body: warm on the sunny side, cool pencil hatching on the other, snow on top"
    rng=random.Random(seed);xs=[p[0] for p in P];ys=[p[1] for p in P];top=lambda x:float(np.interp(x,xs,ys));px,py=peak;_n[0]+=1;i=f'm{_n[0]}'
    d=f'M{xs[0]} {bottom}L'+'L'.join(f'{R(x)} {R(y)}' for x,y in P)+f'L{xs[-1]} {bottom}Z';H=bottom-py
    sp=[(px,py)];x,y=px,py
    while y<bottom:x+=rng.uniform(-10,13)*(1+ (y-py)/H*1.2);y+=H*.055;sp.append((x,y))
    side=lambda y:float(np.interp(y,[q[1] for q in sp],[q[0] for q in sp]))
    b=f'<clipPath id="{i}"><path d="{d}"/></clipPath><path d="{d}" fill="#fbf2e0"/><g clip-path="url(#{i})">'
    b+=f'<path d="M{px} {py}L'+'L'.join(f'{R(a)} {R(c)}' for a,c in sp)+f'L{xs[0]-50} {bottom}L{xs[0]-50} {py}Z" fill="{cold}" fill-opacity=".75" filter="url(#tint)"/><path d="M{px} {py}L'+'L'.join(f'{R(a)} {R(c)}' for a,c in sp)+f'L{xs[-1]+50} {bottom}L{xs[-1]+50} {py}Z" fill="{lit}" fill-opacity=".85" filter="url(#tint)"/>'
    k=0;h1=h2=''
    for _ in range(n):
        x=rng.uniform(xs[0],xs[-1]);t=top(x);y=t+(bottom-t)*rng.random()**1.05;f=(y-py)/H;cold_side=x<side(y)
        if f<snow and rng.random()<.8: continue
        if not cold_side and rng.random()<.62: continue
        l=rng.uniform(10,30)*(.6+f);dr=-1 if x<px else 1;s=dr*(.45+.25*rng.random());p=f'M{R(x)} {R(y)}q{R(s*l*.4)} {R(l*.5)} {R(s*l)} {R(l)}'
        if cold_side:h1+=p
        else:h2+=p
    b+=f'<path d="{h1}" stroke="#4d5b62" stroke-width="1.1" stroke-opacity=".5" fill="none"/><path d="{h2}" stroke="#97713f" stroke-width="1" stroke-opacity=".45" fill="none"/>'
    # snow with a broken lower edge
    ps=[(x,y) for x,y in P if y<py+H*snow*1.02]
    if ps:
        a0,a1=ps[0][0],ps[-1][0];low=[];m=11
        for j in range(m+1):
            x=a1+(a0-a1)*j/m;low.append((x,min(bottom,py+H*snow*(1.0 if j in(0,m) else rng.uniform(.78,1.05) if j%2 else rng.uniform(.6,.78)))))
        b+='<path d="M'+'L'.join(f'{R(x)} {R(y)}' for x,y in ps+low)+'Z" fill="#fffdf6" fill-opacity=".95"/>'+st(low,1.2,a=.4)
        b+=f'<path d="M'+'L'.join(f'{R(a)} {R(c)}' for a,c in [q for q in sp if q[1]<py+H*snow*.7])+f'L{px-H*.08} {py+H*snow*.62}Z" fill="{cold}" fill-opacity=".5"/>'
    b+=st([q for q in sp if q[1]<py+H*.86],1.5,a=.55)
    for off,l0 in((-.32,.3),(.26,.28),(.52,.5),(-.6,.55)):
        x=px+off*H*.75;y=max(top(x),py+H*l0*.6);q=[(x,y)]
        for _ in range(7):x+=rng.uniform(-4,9)*(1 if off>0 else -1);y+=H*.05;q.append((x,y))
        b+=st(q,1.1,a=.4)
    return b+'</g>'+g('pen',st(P,1.8,a=.85))
def sheet(w,h,body,bg=PAPER,fade=None,tex=1):
    m=''
    if fade:
        l,t,r_,bt=fade;m=f'<defs><linearGradient id="fx"><stop offset="0" stop-color="#fff" stop-opacity="{0 if l else 1}"/><stop offset="{l}" stop-color="#fff"/><stop offset="{1-r_}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="{0 if r_ else 1}"/></linearGradient><linearGradient id="fy" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="{0 if t else 1}"/><stop offset="{t}" stop-color="#fff"/><stop offset="{1-bt}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="{0 if bt else 1}"/></linearGradient><mask id="mx"><rect width="{w}" height="{h}" fill="url(#fx)"/></mask><mask id="my"><rect width="{w}" height="{h}" fill="url(#fy)"/></mask></defs>'
        body=f'<g mask="url(#mx)"><g mask="url(#my)">{body}'+(f'<rect width="{w}" height="{h}" filter="url(#fibre)" opacity=".5"/><rect width="{w}" height="{h}" filter="url(#paper)" opacity=".38"/>' if tex else '')+'</g></g>'
    else: body+=f'<rect width="{w}" height="{h}" filter="url(#fibre)" opacity=".5"/><rect width="{w}" height="{h}" filter="url(#paper)" opacity=".38"/>'
    return f'<style>@font-face{{font-family:N;src:url(../../../app/fonts/newsreader.woff2)}}</style><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" stroke-linecap="round" stroke-linejoin="round" style="display:block;background:{bg}">{DEFS}{m}{body}</svg>'
