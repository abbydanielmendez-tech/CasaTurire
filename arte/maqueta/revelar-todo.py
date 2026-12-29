# revelar-todo.py <carpeta de cuadros crudos> <salida> <serie> [parte] [partes]   Revela una serie completa (salta lo ya hecho)
import sys,os,site; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]; sys.path.append(site.getusersitepackages())
from revelar import revelar
e,s,n=sys.argv[1:4]; k,m=(int(sys.argv[4]),int(sys.argv[5])) if len(sys.argv)>5 else (0,1); os.makedirs(f'{s}/{n}',exist_ok=True)
for i,f in enumerate(sorted(os.listdir(f'{e}/{n}'))):
    o=f'{s}/{n}/{f}'
    if i%m==k and not os.path.exists(o): revelar(f'{e}/{n}/{f}').save(o)
