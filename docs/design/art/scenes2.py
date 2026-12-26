from scenes import *
import kit
F=lambda x,y,h,*a,**k:walker(x,y,h*.8,*a,**k)
GREY,WARM,ROSE='#61737d','#b98345','#9d5f4d'
def spline(C,k,m=22):
    xs=np.array(C,float);t=np.linspace(0,len(C)-1,len(C)*m);return _c(xs[:,k],t)
_c=kit._cr
def thread_on(C,i0=0,side=-.0,w=2.2,wob=.22):
    X,Y,W=spline(C,0),spline(C,1),spline(C,2);k=np.arange(X.size);x=X+W*wob*np.sin(k*.21)+W*side
    P=list(zip(x.tolist(),Y.tolist()))[i0*22:];return st(P,w,a=.95),P
def lantern(x,y,s=1,k=1): return ell(x,y-15*s,26*s,24*s,'#ffcf66',.75*k).replace('/>',' filter="url(#soft)"/>')+st([(x,y),(x,y-12*s)],1.6*s**.5)+f'<circle cx="{x}" cy="{y-15*s}" r="{4*s}" fill="#ffe9a8" stroke="{INK}" stroke-width="{1.2*s**.5}"/>'
def tent(x,y,s,c='#f3dcae',lit=True):
    A=(x,y-70*s);b=ell(x,y+2,78*s,10*s,'#5b4a3a',.35).replace('/>',' filter="url(#soft)"/>')
    b+=f'<path d="M{x-62*s} {y}Q{x-26*s} {y-30*s} {A[0]} {A[1]}Q{x+30*s} {y-32*s} {x+70*s} {y}Z" fill="#fbf3e2"/><path d="M{x-62*s} {y}Q{x-26*s} {y-30*s} {A[0]} {A[1]}Q{x+30*s} {y-32*s} {x+70*s} {y}Z" fill="{c}" fill-opacity=".9" filter="url(#tint)"/>'
    b+=f'<path d="M{A[0]} {A[1]}Q{x+30*s} {y-32*s} {x+70*s} {y}L{x+20*s} {y}Q{x+10*s} {y-30*s} {A[0]} {A[1]}Z" fill="#8a7a66" fill-opacity=".28"/>'
    if lit:b+=f'<path d="M{x-24*s} {y}Q{x-8*s} {y-26*s} {A[0]} {A[1]+14*s}Q{x+4*s} {y-26*s} {x+14*s} {y}Z" fill="#ffc95e"/>'
    b+=st([(x-62*s,y),(x+70*s,y)],1.4,a=.6)+cur([(x-62*s,y),(x-24*s,y-33*s),(A[0]+3*s,A[1]-7*s)],2)+cur([(x+70*s,y),(x+30*s,y-34*s),(A[0]-3*s,A[1]-7*s)],2)+cur([(x-24*s,y),(x-9*s,y-28*s),(A[0],A[1]+10*s),(x+5*s,y-28*s),(x+14*s,y)],1.5)
    return b
def laptop(x,y,s): return ell(x,y-9*s,20*s,14*s,'#fff2c0',.8).replace('/>',' filter="url(#soft)"/>')+f'<path d="M{x-11*s} {y-15*s}H{x+11*s}L{x+13*s} {y}H{x-13*s}Z" fill="#fffaf0" stroke="{INK}" stroke-width="{1.7*s**.4}"/>'
def table(x,y,w,s=1):
    return f'<path d="M{x-w/2} {y}H{x+w/2}V{y+7*s}H{x-w/2}Z" fill="#c79a68" stroke="{INK}" stroke-width="1.8"/>'+st([(x-w*.42,y+7*s),(x-w*.45,y+44*s)],2)+st([(x+w*.42,y+7*s),(x+w*.45,y+44*s)],2)
def cam(x,y,s,rg):
    "the squad at a long table: people behind it, laptops lit"
    b=shadow(x,y+44*s,120*s)
    for i,(dx,c,f) in enumerate(((-66,GREY,1),(-24,WARM,1),(22,ROSE,-1),(66,'#b9c7a2',-1))): b+=figure(x+dx*s,y+38*s,96*s,f,c,((.17,-.12),(-.05,-.1)),.03,seed=i+3,eyes=False)
    return g('pen',b+table(x,y,200*s,s)+laptop(x-46*s,y,s)+laptop(x+8*s,y,s)+laptop(x+54*s,y,s))
def earth(rg,W,H,gy,left='#6f6a64',right='#a9b264',seed=21,slope=(46,64)):
    G=ridge(-20,W+20,[(0,gy-slope[0],W*.3,W*.3),(W,gy-slope[1],W*.3,60)],gy-14,seed,3,9)
    return land(G,H+20,'#f1e2c4',1)+f'<g filter="url(#tint)">'+land(G,H+20,'#d8c493',.55)+'</g>'+g('wash',ell(W*.1,gy+50,W*.22,60,left,.5)+ell(W*.9,gy+70,W*.24,60,right,.75))+g('pen',st(G,1.6,a=.55))+ground(rg,0,W*.46,gy,H,int(W*.09))+ground(rg,W*.46,W,gy+10,H,int(W*.07),'#7c7a45')
def meadow(rg,x0,x1,y0,y1,n):
    b=''
    for _ in range(n):
        x=rg.uniform(x0,x1);y=rg.uniform(y0,y1);b+=g('pen',grass(rg,x,y,9,17)) if rg.random()<.5 else ''
    return b
def hero2(mob=False):
    W,H=(1000,1120) if mob else (1600,680);rg=random.Random(2);b='';gy=800 if mob else 575
    if mob:px,py=600,330;mx0,mx1=110,1130;C=[(330,1200,130),(430,1050,100),(560,950,72),(500,870,50),(590,800,36),(690,745,27),(640,690,20),(560,640,15),(620,580,11),(655,525,8),(615,470,5.5),(594,420,3.8),(599,372,2.4)];sx,sy,sr=880,590,36
    else:px,py=1060,96;mx0,mx1=560,1640;C=[(430,740,170),(600,668,122),(800,612,80),(960,574,52),(1075,528,36),(1140,482,27),(1070,436,20),(985,392,15),(1040,340,11),(1096,294,8),(1060,246,5.4),(1046,200,3.8),(1058,146,2.4)];sx,sy,sr=1370,322,36
    cx,cy,rx,ry=(255,230,215,130) if mob else (258,232,212,132)
    b+=g('wash',ell(cx,cy,W*(.27 if not mob else .42),H*.30,'#7f8587',.6)+ell(W*.05,H*.62,W*.2,H*.2,'#8f9190',.45)+ell(sx-60,sy-30,W*.36,H*.34,'#ffd27c',.75)+ell(W*.6,H*.13,W*.26,H*.16,'#bcd6dc',.75)+ell(W*.97,H*.25,W*.17,H*.18,'#f6b99a',.65))+sun(sx,sy,sr)
    base=gy-60
    b+=land(ridge(-20,W+20,[(W*.04,base-110,260,300),(W*.36,base-80,260,240),(W*.98,base-180,320,200)],base-10,3,5),gy+40,'#c9c6ba',.6)+land(ridge(-20,W+20,[(W*.93,base-110,260,200),(W*.5,base-46,200,200)],base+6,8,4),gy+40,'#e9cfa0',.6)
    M=ridge(mx0,mx1,[(px,py,(px-mx0)*.98,(mx1-px)*.74),(px-(px-mx0)*.42,py+(base-py)*.44,(px-mx0)*.5,170),(px+(mx1-px)*.38,py+(base-py)*.52,160,(mx1-px)*.5)],base+34,11,5)
    b+=massif(M,(px,py),gy+30,7,n=1700)+earth(rg,W,H,gy)
    b+=route(C,0,edge=.45);t,P=thread_on(C,3 if not mob else 3)
    b+=g('pen',flag(px+1,py+6,1.05))
    ft=lambda i:C[i]
    b+=F(px-20,py+27,46,1,WARM,((.2,-.3),(-.1,-.05)),.05,seed=5)
    a,c=(ft(8),ft(7));b+=F(a[0]+4,a[1]+4,58,-1,WARM,((.30,-.02),(-.12,-.02)),.06,seed=6)+F(c[0]-6,c[1]+4,60,1,ROSE,((.30,-.40),(-.12,-.02)),.10,seed=7)
    b+=F(ft(4)[0]+6,ft(4)[1]+3,78,1,GREY,((.14,-.12),(-.14,-.06)),.10,seed=8)
    tr=[(1262,548,84),(1440,572,124),(1352,552,58),(1545,590,96)] if not mob else [(860,800,100),(800,786,60),(945,850,150)]
    for x,y,h in tr:b+=g('pen',tree(rg,x,y,h))
    tx=(300,598,.95) if not mob else (150,832,1.0)
    b+=g('pen',tent(tx[0]-190*tx[2],tx[1]+4,1.05*tx[2])+tent(tx[0]+165*tx[2],tx[1]-8,.85*tx[2],'#e9c3a4'))+g('pen',tent(300,590,.7,'#e6d3b3'))+lantern(212,602,.9)+lantern(388,600,.9)+F(560,628,84,1,'#5d7466',((.14,-.1),(0,0)),.1) if not mob else b*0+g('pen',tent(120,850,1.2)+tent(255,836,.9,'#e9c3a4'))+lantern(330,850,1.1)
    b+=meadow(rg,W*.66,W-10,gy+34,H-6,28)
    for _ in range(9):b+=grass(rg,rg.uniform(5,W*.25),rg.uniform(gy+56,H-8),7,13,'#6d675c')
    b+=birds(W*.545 if not mob else 700,H*.2 if not mob else 250,1.1)
    # the thread leaves the tangle, loosens in two loops, lands, and becomes the way up
    s=C[3];e=[(cx+rx*.75,cy+ry*.35)]
    if not mob:L=[(cx+rx*.7,cy+20),(520,300),(600,262),(640,214),(596,186),(566,232),(616,300),(700,340),(748,310),(726,274),(690,304),(716,380),(760,470),(850,560),(s[0]-s[2]*.2,s[1]+4)]
    else:L=[(cx+rx*.7,cy+30),(500,330),(540,270),(490,236),(456,290),(470,390),(380,520),(300,560),(270,510),(320,490),(340,570),(330,680),(380,800),(440,880),(s[0]-6,s[1]+2)]
    b+=g('pen',tang(cx,cy,rx,ry,44,3,w=1.35)+cur(L,2.2)+t)
    if not mob:b+=label('Not knowing where to start',258,414,25,anchor='middle')+label('Base Camp',300,512,27,anchor='middle')+label('The Climb',858,268,27,anchor='end')+label('The Peak',1106,112,27)
    else:b+=label('Not knowing where to start',250,418,34,anchor='middle')+label('Base Camp',188,908,37,anchor='middle')+label('The Climb',752,508,37)+label('The Peak',648,340,37)
    return sheet(W,H,b,fade=(0,.14,0,0))
def feet(P,x): return float(np.interp(x,[p[0] for p in P],[p[1] for p in P]))+5
def camp2():
    W,H=960,680;rg=random.Random(8);b=g('wash',ell(250,170,330,190,'#858b8e',.6)+ell(760,330,330,190,'#ffd58a',.7)+ell(620,90,260,90,'#bcd3d9',.7))+sun(842,356,24)
    b+=land(ridge(-20,980,[(120,300,220,260),(560,330,260,260),(930,270,260,100)],400,5,6),480,'#c5c6bd',.7)+massif(ridge(330,1010,[(690,150,320,330)],440,6,5),(690,150),480,4,n=800)
    b+=earth(rg,W,H,446)+route([(300,760,130),(430,640,86),(570,560,54),(660,505,34),(720,462,22),(704,424,13),(676,384,8),(694,338,5),(684,290,3)],0,edge=.4)
    b+=g('pen',tree(rg,900,500,150)+tree(rg,832,476,90)+tent(150,560,1.7)+tent(440,500,1.0,'#e9c3a4'))+lantern(262,566,1.5)+F(500,600,150,1,GREY,((.33,-.12),(-.13,.0)),.06,seed=2)+F(640,596,158,-1,WARM,((.34,-.18),(-.13,.0)),.06,seed=3)+lantern(742,590,1.5)
    b+=g('pen',tang(170,215,132,84,30,5,w=1.3)+cur([(280,240),(340,300),(392,270),(360,236),(330,290),(380,380),(420,470),(452,500),(500,534),(552,520)],2.1)+cur([(552,520),(572,540),(584,512)],2.1))+meadow(rg,620,950,620,672,9)+meadow(rg,10,220,620,672,4)
    return sheet(W,H,b)
def climb2():
    W,H=960,680;rg=random.Random(9);b=g('wash',ell(160,200,320,220,'#a9b3b7',.6)+ell(300,440,360,200,'#ffd58a',.75)+ell(700,100,300,120,'#bcd6dc',.7))+sun(196,330,30)
    b+=land(ridge(-20,980,[(110,420,200,220),(420,390,240,260)],500,5,6),700,'#d9c7a2',.7)+land(ridge(-20,980,[(300,500,220,220)],580,7,6),700,'#c0bfa6',.7)
    b+=massif(ridge(-20,1100,[(800,40,620,420),(500,330,300,120)],690,14,6),(800,40),720,3,snow=.2,n=2100)
    C=[(300,730,110),(420,640,84),(590,580,60),(720,520,46),(700,455,34),(590,405,27),(560,350,21),(660,300,16),(745,255,12),(735,205,8),(770,150,5),(792,90,3)]
    b+=route(C,0,edge=.55);t,P=thread_on(C,0,w=2.4);b+=g('pen',t)+g('pen',flag(802,44,1.1))
    b+=F(698,455,150,-1,WARM,((.33,.02),(-.13,-.02)),.06,seed=6)+F(548,512+58,158,1,ROSE,((.36,-.40),(-.15,.0)),.10,seed=7)+F(748,252,62,1,GREY,((.15,-.1),(-.14,-.05)),.1,seed=9)
    for x,y in((470,600),(770,500),(520,372),(790,236)):b+=lantern(x,y,1.2)
    b+=g('pen',tree(rg,150,640,150)+tree(rg,60,660,110))+meadow(rg,10,260,650,676,7)+birds(330,150,1.2) 
    return sheet(W,H,b)
def peak2(wide=False):
    W,H=960,680;rg=random.Random(10);b=g('wash',ell(480,300,520,200,'#ffd27c',.8)+ell(180,90,300,110,'#bcd6dc',.8)+ell(840,150,240,130,'#f6b99a',.7))+sun(300,330,40)
    for i,(y,c) in enumerate(((400,'#e7cba0'),(450,'#cfc6ae'),(505,'#b3bdb8'))):b+=land(ridge(-20,980,[(120+170*i,y-70+i*9,200,220),(640-60*i,y-56,240,260)],y,4+i,6),720,c,.75)+g('wash',ell(480,y+44,560,26,'#fffaf0',.95))
    M=ridge(250,1200,[(690,330,420,430)],760,17,5);b+=massif(M,(690,330),740,6,snow=.45,n=900)
    b+=g('pen',flag(722,feet(M,722)+4,2.3))+F(668,feet(M,668),118,-1,WARM,((.16,-.1),(-.14,-.04)),.04,seed=6)+F(596,feet(M,596),112,-1,ROSE,((.15,-.1),(-.14,-.03)),.05,seed=7)
    b+=g('pen',cur([(650,318),(600,470),(520,540),(480,510),(520,480),(540,560),(470,640),(430,700)],2.2))+birds(440,170,1.4)
    return sheet(W,H,b)
def week():
    W,H=1600,560;rg=random.Random(12);gy=420;b=g('wash',ell(130,190,300,180,'#9aa1a2',.5)+ell(900,250,640,190,'#ffd27c',.8)+ell(640,70,360,80,'#bcd6dc',.7)+ell(1500,150,200,130,'#f6b99a',.65))+sun(1180,300,36)
    b+=land(ridge(-20,1620,[(480,250,300,320),(1010,300,300,260),(1500,250,260,200),(80,330,200,240)],390,5,5),480,'#d3cdb8',.75)+earth(rg,W,H,gy,slope=(20,30))
    b+=g('pen',tree(rg,1450,480,240)+tree(rg,1570,468,160)+tree(rg,1330,446,90)+tree(rg,70,470,170)+tent(300,478,1.35)+tent(1210,484,1.2,'#e9c3a4'))
    b+=route([(470,640,120),(560,560,90),(610,500,60),(590,462,40),(520,440,24),(470,428,14),(440,420,7)],0,edge=.4)
    b+=lantern(420,506,1.9)+lantern(1100,512,1.9)+cam(800,462,1.75,rg)+F(560,520,166,1,GREY,((.28,-.34),(-.14,.0)),.10,seed=11)
    b+=meadow(rg,1180,1590,505,554,18)+meadow(rg,20,250,510,554,8)+birds(860,120,1.3)
    return sheet(W,H,b,fade=(.05,.16,.05,.14))
def night2():
    W,H=1600,680;rg=random.Random(14);b=f'<linearGradient id="nk" x2="0" y2="1"><stop offset="0" stop-color="#102c3a"/><stop offset=".55" stop-color="#1d4a5e"/><stop offset=".8" stop-color="#5d7480"/><stop offset=".9" stop-color="#c99a78"/></linearGradient><rect width="{W}" height="{H}" fill="url(#nk)"/>'
    b+=g('wash',ell(1150,500,520,110,'#f2a96b',.75)+ell(700,180,420,120,'#2b6076',.7)+ell(1450,160,260,130,'#0b2230',.6))
    b+=''.join(f'<circle cx="{R(rg.uniform(500,1590))}" cy="{R(rg.uniform(8,250))}" r="{rg.choice([1,1.4,2])}" fill="#fff4d8" opacity="{rg.uniform(.4,1):.2f}"/>' for _ in range(110))
    b+='<path d="M1408 76C1392 112 1420 146 1456 136C1432 162 1382 152 1376 114C1372 96 1386 80 1408 76Z" fill="#ffe2a0"/>'
    b+=land(ridge(-20,1620,[(300,470,300,320),(1540,420,300,200)],540,5,6),700,'#29505f',.9)
    kit.INK='#16262e'
    M=ridge(620,1660,[(1120,150,480,410),(880,360,210,160)],590,11,5);b+=massif(M,(1120,150),640,7,lit='#54798a',cold='#1f4354',n=1300).replace('#fbf2e0','#2c5668')
    G=ridge(-20,1620,[(0,560,500,500),(1600,570,500,80)],596,21,4,9);b+=land(G,700,'#12303d',1)+g('wash',ell(1100,640,600,40,'#29505a',.7))
    C=[(760,740,120),(900,668,84),(1050,622,54),(1160,582,36),(1210,540,27),(1130,494,20),(1050,448,15),(1100,396,11),(1156,348,8),(1120,300,5.4),(1106,252,3.8),(1118,200,2.4)]
    b+=route(C,0,c='#8b7a5c',edge=.2);t,P=thread_on(C,1,w=2.2);b+=t.replace('#33302f','#fff1cf')
    for i in range(1,11):
        for s in((-1,1) if i<6 else (-1,)):b+=lantern(C[i][0]+s*(C[i][2]+8),C[i][1]+4,max(.5,C[i][2]/62) if i<7 else .45,1)
    b+=g('pen',flag(1122,154,1.2))+g('pen',tent(640,630,1.1)+tent(790,618,.8,'#e9c3a4'))+lantern(710,634,1,1)+F(1100,feet(M,1100)+2,48,1,WARM,((.2,-.3),(-.1,-.05)),.05,seed=5)
    b+=F(1072,452,56,1,ROSE,((.30,-.4),(-.12,-.02)),.1,seed=7)+F(1102,402,54,-1,WARM,((.3,-.02),(-.12,-.02)),.06,seed=6)
    return sheet(W,H,b,bg='#102c3a')
A={'hero':(hero2,1600,680),'herom':(lambda:hero2(True),1000,1120),'camp':(camp2,960,680),'climb':(climb2,960,680),'peak':(peak2,960,680),'week':(week,1600,560),'night':(night2,1600,680)}
if __name__=='__main__':
    for n in(sys.argv[1:] or A):open(n+'.html','w').write(A[n][0]())
