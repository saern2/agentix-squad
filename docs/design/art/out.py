from PIL import Image,ImageEnhance;import os
D='../../../public/images/scenes/';os.makedirs(D,exist_ok=True)
for n,o,w,cap in(('hero','journey',2000,190),('herom','journey-tall',1080,150),('camp','base-camp',960,75),('climb','the-climb',960,75),('peak','the-peak',960,75),('night','night',1800,120)):
    i=Image.open(n+'.png').convert('RGB');i=ImageEnhance.Color(i).enhance(.74);i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
    for q in range(84,20,-4):
        i.save(D+o+'.webp',quality=q,method=6)
        if os.path.getsize(D+o+'.webp')<cap*1024:break
    print(o,i.size,q,os.path.getsize(D+o+'.webp')//1024)
W=Image.new('RGB',(1600,1900),'#777')
def a(n,w,x,y):
    i=Image.open(D+n+'.webp').convert('RGB');W.paste(i.resize((w,i.height*w//i.width)),(x,y))
a('journey',1600,0,0);a('base-camp',530,0,690);a('the-climb',530,535,690);a('the-peak',530,1070,690);a('journey-tall',470,1130,1075);a('night',900,0,1480);W.save('all.png')
