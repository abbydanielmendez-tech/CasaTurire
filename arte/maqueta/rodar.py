# rodar.py <A|D> <ancho> <alto> <muestras> <carpeta> <total> [desde] [paso] [lista t0,t1,...]   Rueda una de las dos escenas de la maqueta.
import sys,os,time,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,casa; from mathutils import Vector as V
esc,an,al,mu,sal,tot=sys.argv[1],*map(int,sys.argv[2:5]),sys.argv[5],int(sys.argv[6]); des,paso=(int(sys.argv[7]),int(sys.argv[8])) if len(sys.argv)>8 else (0,1); ret=al>an
os.makedirs(sal,exist_ok=True); casa.limpiar(); casa.materiales(); P=casa.casa(); casa.jardin(P['base']); oro=casa.lineas(); c=casa.escena(an,al,mu)
s5=lambda a,b,t:(lambda x:x*x*x*(x*(6*x-15)+10))(max(0,min(1,(t-a)/(b-a))))
# t, posicion, punto de mira, lente, lente en vertical, desplazamiento vertical
K={'A':[(0,(47,-73,42),(0,1,1.5),44,34,.075),(.28,(30,-80,31),(0,-2,2),42,33,.07),(.48,(9,-62,21),(0,-4,3),38,29,.045),(.62,(.6,-49,9.5),(0,-2,3.6),34,27,.02),(.78,(0,-27,4.6),(0,0,3.5),31,27,0),(.9,(0,-13.5,3.05),(0,0,3.0),30,27,-.03),(1,(0,-8.05,2.7),(0,0,2.62),30,27,-.07)],
   'D':[(0,(0,-57,11.2),(0,0,5.4),25.7,25.7,0),(.14,(-3,-59,13.5),(0,0,5.6),27,24,0),(.4,(-30,-62,31),(-2,4,9),34,23,0),(.66,(-52,-55,43),(-6,8,8.5),42,29,0),(1,(-60,-60,44),(-6.5,7,1.6),37,36,-.085)]}[esc]
def en(t):
    i=next((i for i in range(len(K)-1) if t<=K[i+1][0]),len(K)-2); a,b=K[i],K[i+1]; u=(t-a[0])/(b[0]-a[0]); q=lambda j:K[max(0,min(len(K)-1,j))]
    def h(f):
        p0,p1,p2,p3=(f(q(i-1)),f(a),f(b),f(q(i+2))); t0,t1,t2,t3=(q(i-1)[0],a[0],b[0],q(i+2)[0]); m1=(p2-p0)/((t2-t0) or 1)*(t2-t1); m2=(p3-p1)/((t3-t1) or 1)*(t2-t1)
        if i==0: m1=(p2-p1)*.6
        if i==len(K)-2: m2=(p2-p1)*.5
        return p1*(2*u**3-3*u*u+1)+m1*(u**3-2*u*u+u)+p2*(-2*u**3+3*u*u)+m2*(u**3-u*u)
    return h(lambda k:V(k[1])),h(lambda k:V(k[2])),h(lambda k:float(k[4 if ret else 3])),h(lambda k:float(k[5]))
cu=[float(x) for x in sys.argv[9].split(',')] if len(sys.argv)>9 else None
for f in (range(des,tot,paso) if not cu else range(len(cu))):
    sal_=os.path.join(sal,f'{esc.lower()}-{f:03d}.png')
    if not cu and os.path.exists(sal_): continue
    t=cu[f] if cu else f/(tot-1); e,o,l,d=en(t); c.location=e; c.rotation_euler=(o-e).to_track_quat('-Z','Y').to_euler(); c.data.lens=l; c.data.shift_y=(d*.75 if d<0 else 0) if ret else d
    if esc=='A':
        g=s5(.03,.6,t); oro[0].data.bevel_factor_end=oro[1].data.bevel_factor_end=.42+.58*g; g=s5(.52,.92,t); oro[2].data.bevel_factor_end=max(.0001,g); oro[2].hide_render=g<.002
        for sx in(-1,1): bpy.data.objects[f'hoja{sx}'].rotation_euler.z=sx*1.78*s5(.74,.97,t)
    else:
        for q in oro: q.data.bevel_factor_end=1
        oro[0].data.bevel_factor_start=oro[1].data.bevel_factor_start=.42
        P['alta'].location.z=6.6*(s5(.12,.44,t)-s5(.62,.88,t)); P['techo'].location.z=15.5*(s5(.1,.46,t)-s5(.68,.97,t))
        for sx in(-1,1): bpy.data.objects[f'hoja{sx}'].rotation_euler.z=sx*1.78
    q=time.time(); bpy.context.scene.render.filepath=sal_; bpy.ops.render.render(write_still=True); print('CUADRO',esc,f,round(t,3),round(time.time()-q,1),flush=True)
