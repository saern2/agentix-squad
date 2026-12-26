from kit import *
import sys
GREY,WARM,ROSE='#bfc7ca','#efc27a','#e6a58c'
def sun(x,y,r,rays_=False,k=1):
    b=ell(x,y,r*5.5,r*4,'#ffd978',.55*k).replace('/>',' filter="url(#glow)"/>')+ell(x,y,r*2.4,r*2.2,'#fff0b8',.9*k).replace('/>',' filter="url(#glow)"/>')
    if rays_:
        rg=random.Random(4);p=''
        for i in range(46):
            a=math.pi*(1.03+.94*i/45);q=r*rg.uniform(1.35,1.6);l=r*rg.uniform(2.2,4.6);p+=f'M{R(x+q*math.cos(a))} {R(y+q*math.sin(a))}L{R(x+l*math.cos(a))} {R(y+l*math.sin(a))}'
        b+=f'<path d="{p}" stroke="#d99a3c" stroke-width="1.1" stroke-opacity=".5"/>'
    return b+f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff8dc" fill-opacity=".95"/>'
def flag(x,y,s=1): return cur([(x,y),(x-1*s,y-34*s)],2.2*s**.5)+f'<path d="M{x-1*s} {y-34*s}q{8*s} {-5*s} {14*s} 0t{13*s} 0l{-2*s} {13*s}q{-7*s} {4*s} {-12*s} 0t{-12*s} {1*s}z" fill="#d9583c" stroke="{INK}" stroke-width="{1.7*s**.5}"/>'
def ground(rng,x0,x1,y0,y1,n,c='#6b5a45'):
    p=''
    for _ in range(n):
        x=rng.uniform(x0,x1);y=y0+(y1-y0)*rng.random()**.8;l=rng.uniform(5,18);p+=f'M{R(x)} {R(y)}q{R(l/2)} {R(rng.uniform(-2,2))} {R(l)} 0'
    return f'<path d="{p}" stroke="{c}" stroke-width="1.1" stroke-opacity=".42" fill="none"/>'
def hero(mob=False):
    W,H=(1000,1180) if mob else (1600,680);rg=random.Random(2);b=''
    # where things stand
    gy=720 if mob else 590
    if mob: LX,GX,fh=215,500,330;px,py=690,150;mx0,mx1=330,1120;C=[(560,1110,150),(640,960,120),(600,840,84),(520,752,58),(600,680,42),(735,628,31),(740,566,23),(655,506,17),(668,442,12),(728,384,8.5),(700,322,6),(690,262,4.2),(700,206,3)];sx,sy,sr=905,430,34
    else: LX,GX,fh=235,560,300;px,py=1130,112;mx0,mx1=700,1660;C=[(640,690,170),(760,640,128),(905,588,82),(1000,548,52),(1105,512,36),(1190,472,27),(1130,428,20),(1050,388,15),(1085,338,11),(1155,296,8),(1130,248,5.6),(1112,204,4),(1128,160,2.6)];sx,sy,sr=1400,330,34
    b+=g('wash',ell(W*.12,H*.32,W*.26,H*.30,'#7f8587',.62)+ell(W*.06,H*.66,W*.2,H*.2,'#8f9190',.5)+ell(W*.80,H*.42,W*.36,H*.36,'#ffd27c',.7)+ell(W*.62,H*.15,W*.24,H*.16,'#bcd6dc',.75)+ell(W*.95,H*.2,W*.16,H*.16,'#f6c3a0',.6))
    b+=sun(sx,sy,sr)
    base=gy-60
    b+=land(ridge(-20,W+20,[(W*.02,base-120,260,300),(W*.42,base-90,260,240),(W*.98,base-190,320,200)],base-10,3,5),gy+40,'#cbc4b4',.55)
    b+=land(ridge(W*.3,W+20,[(W*.93,base-110,260,200),(W*.5,base-46,200,200)],base+6,8,4),gy+40,'#e9c58d',.6)
    M=ridge(mx0,mx1,[(px,py,(px-mx0)*.98,(mx1-px)*.72),(px-(px-mx0)*.42,py+(base-py)*.42,(px-mx0)*.5,170),(px+(mx1-px)*.38,py+(base-py)*.5,160,(mx1-px)*.5)],base+34,11,5)
    b+=massif(M,(px,py),gy+30,7,n=1500 if not mob else 1500)
    # near ground
    G=[(x,y) for x,y in ridge(-20,W+20,[(W*.0,gy-46,W*.3,W*.3),(W*1.0,gy-64,W*.3,60)],gy-14,21,3,9)]
    b+=land(G,H+20,'#f1e2c4',1)+f'<g filter="url(#tint)">'+land(G,H+20,'#d8c493',.55)+'</g>'
    b+=g('wash',ell(W*.1,gy+50,W*.22,60,'#6f6a64',.55)+ell(W*.9,gy+70,W*.22,60,'#a9b264',.75))+g('pen',st(G,1.6,a=.55))
    b+=ground(rg,0,W*.46,gy,H,190)+ground(rg,W*.46,W,gy+10,H,110,'#7c7a45')
    b+=route(C,26,edge=.5)
    b+=g('pen',flag(px+4,py+4,1.05))
    # someone already up there, and someone on the way
    b+=g('pen',figure(px-24,py+14,54,1,WARM,((.2,-.3),(-.1,-.05)),.05,seed=5,eyes=False))
    i=8 if not mob else 6;b+=g('pen',figure(C[i][0]+2,C[i][1]+2,58 if not mob else 66,-1 if not mob else 1,ROSE,((.18,-.2),(-.12,-.02)),.09,seed=6,eyes=False))
    for x,y,h in ([(1330,560,84),(1475,585,120),(1410,556,60),(820,556,56)] if not mob else [(905,700,110),(820,684,64),(960,760,150)]): b+=g('pen',tree(rg,x,y,h))
    for _ in range(26 if not mob else 22):
        x=rg.uniform(W*.62,W-10) if not mob else rg.uniform(W*.74,W-10);y=rg.uniform(gy+26,H-6);b+=g('pen',grass(rg,x,y,9,17)) if rg.random()<.45 else flower(rg,x,y,rg.uniform(20,36),rg.choice(['#f0bb4a','#fff8ea','#e98f6d','#f0bb4a']))
    for _ in range(9): b+=grass(rg,rg.uniform(5,W*.3),rg.uniform(gy+20,H-8),7,13,'#6d675c')
    b+=birds(W*.60 if not mob else 420,H*.17 if not mob else 250,1.1)
    # learner under the tangle; the guide takes the loose end
    ya=gy+34;hd=(.30,-.10);gh=(.36,-.16);h1=hand(LX,ya,fh,hd,1);h2=hand(GX,ya,fh*1.04,gh,-1);hx,hy=LX+fh*.02+fh*.02,ya-fh*.86
    b+=shadow(LX+20,ya+2,80)+shadow(GX+10,ya+2,86)
    b+=g('pen',tang(LX+6,hy-fh*.42,fh*.62,fh*.36,34,3,(hx,hy,fh*.135)))
    b+=g('pen',figure(LX,ya,fh,1,GREY,(hd,(-.13,.0)),.05,seed=1,tilt=.02))+g('pen',figure(GX,ya,fh*1.04,-1,WARM,(gh,(-.40,-.17)),.07,seed=2))
    e=hand(GX,ya,fh*1.04,(-.40,-.17),-1)
    b+=g('pen',cur([(LX+fh*.52,hy-fh*.5),(LX+fh*.72,hy-fh*.28),(LX+fh*.66,hy+fh*.02),((h1[0]+h2[0])/2+14,h2[1]-fh*.16),h2],1.9)+cur([h2,((h1[0]+h2[0])/2,h1[1]+34),h1],1.9))
    c=C[4 if not mob else 3];b+=g('pen',cur([e,(e[0]+50,e[1]+46),(c[0]-c[2]-30,c[1]-26),(c[0]-c[2]+4,c[1])] if not mob else [e,(e[0]+34,e[1]+30),(c[0]+c[2]+34,c[1]-20),(c[0]+c[2]-4,c[1])],1.9))
    if not mob: b+=text('which tool?',26,92,29,-8)+text('where do I start?',20,330,28,-6)+text('is this any good?',452,150,29,6)+text('try it this way',640,300,30,-6)
    else: b+=text('which tool?',26,250,34,-8)+text('is this any good?',430,360,34,5) if 0 else text('where do I start?',24,190,40,-6)+text('try it this way',545,470,38,-5)
    return sheet(W,H,b,fade=(0,.16,0,.0) if not mob else (0,.12,0,0))
if __name__=='__main__':
    open('hero.html','w').write(hero());open('herom.html','w').write(hero(True))
