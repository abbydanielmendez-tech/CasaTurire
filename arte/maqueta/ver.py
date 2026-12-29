# ver.py <ancho> <alto> <muestras> <carpeta> nombre:x,y,z:mx,my,mz:lente ...   vistas sueltas de prueba
import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,casa; from mathutils import Vector as V
t=time.time(); a,h,m=map(int,sys.argv[1:4]); casa.limpiar(); casa.materiales(); p=casa.casa(); casa.jardin(p['base']); casa.lineas(); c=casa.escena(a,h,m); print('obra',round(time.time()-t,1),'s',sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'),'caras')
for q in sys.argv[5:]:
    if q.startswith('capas='):
        for n,z in zip(('baja','alta','techo'),map(float,q[6:].split(','))): bpy.data.objects['capa-'+n].location.z=z
        continue
    if q.startswith('hojas='):
        for sx in(-1,1): bpy.data.objects[f'hoja{sx}'].rotation_euler.z=sx*float(q[6:])
        continue
    n,e,o,l=q.split(':'); e=V(map(float,e.split(','))); o=V(map(float,o.split(','))); c.location=e; c.rotation_euler=(o-e).to_track_quat('-Z','Y').to_euler(); c.data.lens=float(l)
    t=time.time(); bpy.context.scene.render.filepath=os.path.join(sys.argv[4],n+'.png'); bpy.ops.render.render(write_still=True); print(n,round(time.time()-t,1),'s')
