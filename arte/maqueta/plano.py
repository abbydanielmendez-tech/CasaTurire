# plano.py <salida.png>  Dibuja el plano de conjunto sobre el que se apoya la maqueta. 1 unidad = 1 metro; lienzo de 200 x 200 m.
import sys,math,site
sys.path.append(site.getusersitepackages())
from PIL import Image,ImageDraw,ImageFont
N,M=8192,200; E=N/M
im=Image.new('L',(N,N),255); d=ImageDraw.Draw(im)
P=lambda x,y:((x+M/2)*E,(M/2-y)*E)
def L(p,g=1.0,t=.09): d.line([P(*q) for q in p],fill=int(255*(1-min(1,g*1.55))),width=max(3,int(t*E*1.5)),joint='curve')
def R(x0,x1,y0,y1,g=.6,t=.09): L([(x0,y0),(x1,y0),(x1,y1),(x0,y1),(x0,y0)],g,t)
def C(x,y,r,g=.5,t=.08,a0=0,a1=360,n=120): L([(x+r*math.cos(math.radians(a0+(a1-a0)*i/n)),y+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)],g,t)
def D(p,g=.5,t=.08,l=1.2,h=.8):
    for (x0,y0),(x1,y1) in zip(p,p[1:]):
        k=math.hypot(x1-x0,y1-y0); a=0
        while a<k: b=min(k,a+l); L([(x0+(x1-x0)*a/k,y0+(y1-y0)*a/k),(x0+(x1-x0)*b/k,y0+(y1-y0)*b/k)],g,t); a=b+h
def cota(x0,y0,x1,y1,g=.45):
    L([(x0,y0),(x1,y1)],g,.06); k=math.hypot(x1-x0,y1-y0); ux,uy=(x1-x0)/k,(y1-y0)/k
    for x,y in((x0,y0),(x1,y1)): L([(x-uy*.8,y+ux*.8),(x+uy*.8,y-ux*.8)],g,.06); L([(x-.5*(ux+uy),y-.5*(uy-ux)),(x+.5*(ux+uy),y+.5*(uy-ux))],g,.12)
# ejes de la retícula, con sus globos
for x in(-14.2,-11,-4.5,4.5,11,14.2): D([(x,-13),(x,38)],.3,.05,2.4,.8); C(x,39.3,1.3,.4)
for y in(-4.6,0,8.7,17.4,26,29.2): D([(-19,y),(19,y)],.3,.05,2.4,.8); C(20.3,y,1.3,.4)
# muros de la casa
for k in(0,.35): R(-14.2+k,14.2-k,-3.2+k,29.2-k,.5)
for k in(0,.3): R(-11+k,11-k,k,26-k,.75,.12)
# lago y curvas de nivel hacia el fondo
def curva(b,amp,f,g,t=.07): L([(x,b+amp*math.sin(x*f)+amp*.6*math.sin(x*f*2.3+1.4)+.0012*(x+20)**2) for x in range(-100,101,1)],g,t)
for i in range(14): curva(48+i*2.9,3.2-.1*i,.055+.001*i,.42-.02*i)
for i in range(9): L([(-34-i*3.1+3*math.sin(y*.07+i*.3)-.0016*(y-10)**2,y) for y in range(-100,60,1)],.34-.02*i,.06)
for i in range(9): L([(36+i*3.3+2.6*math.sin(y*.06+i*.4)+.0016*(y-6)**2,y) for y in range(-100,60,1)],.34-.02*i,.06)
# avenida, y los dos caminos que rodean el jardín
def lado(s,o):
    q=[(s*o,-100),(s*o,-66)]
    for i in range(41):
        t=i/40; a=(o,-66);b=(o+1,-50);c=(24+o*.5,-34);e=(25+o,-6)
        q.append((s*((1-t)**3*a[0]+3*(1-t)**2*t*b[0]+3*(1-t)*t*t*c[0]+t**3*e[0]),(1-t)**3*a[1]+3*(1-t)**2*t*b[1]+3*(1-t)*t*t*c[1]+t**3*e[1]))
    return q+[(s*(25+o),18)]
for s in(1,-1):
    L(lado(s,2.6),.6,.1); L(lado(s,3.0),.35,.06); D(lado(s,0),.3,.06,1.6,1.2)
    int_=[(x-s*5.0 if y>-52 else x,y) for x,y in lado(s,2.6) if y>-49]; L(int_,.6,.1); L([(x-s*.5,y) for x,y in int_],.35,.06)
# estanque y sendero
for r,g in((3.75,.75),(4.1,.4),(6.9,.5),(7.3,.3)): C(0,-26.5,r,g)
for y in range(-19,-8): L([(-.8,y),(.8,y)],.4,.06)
L([(-.8,-19.4),(-.8,-8)],.5); L([(.8,-19.4),(.8,-8)],.5)
# piscina, jacuzzi y pérgola
C(-26,12,14.6,.45,.1,35,215); C(-26,12,15.4,.3,.06,35,215); C(-26,12,13.2,.3,.06,35,215)
for x0,x1,y0,y1 in((-40,-14.2,0,28),): D([(x0,y0),(x1,y0)],.35); D([(x0,y0),(x0,y1)],.35)
# cotas sin números: el modelo es ilustrativo
cota(-14.2,-9,14.2,-9); cota(17,-3.2,17,29.2); cota(-11,33,11,33); cota(-44,-2,-14.2,-2)
L([(44,30),(44,40)],.6,.1); L([(44,40),(42.4,36)],.6,.1); L([(44,40),(45.6,36)],.6,.1); C(44,34,3.6,.4)
f=ImageFont.truetype('arial.ttf',int(1.5*E)); f2=ImageFont.truetype('arial.ttf',int(.95*E))
def T(x,y,s,ft,g=.55,tr=.5):
    X,Y=P(x,y)
    for ch in s: d.text((X,Y),ch,font=ft,fill=int(255*(1-g))); X+=d.textlength(ch,font=ft)+tr*E
T(18,-46,'CASA TURIRE',f); T(18,-48.6,'PLANTA DE CONJUNTO',f2,.45); T(18,-50.4,'TURRIALBA, COSTA RICA',f2,.45)
im.save(sys.argv[1]); print('plano',im.size)
