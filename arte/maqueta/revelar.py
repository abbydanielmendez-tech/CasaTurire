# revelar.py <entrada.png> <salida> [ancho]   Etalonaje y resplandor de la linea dorada
import sys,site; sys.path.append(site.getusersitepackages())
import numpy as np; from PIL import Image,ImageFilter,ImageChops
def revelar(e):
    im=Image.open(e).convert('RGB'); a=np.asarray(im).astype(np.float32)/255; r,g,b=a[...,0],a[...,1],a[...,2]
    oro=np.clip((r-b-.34)*4,0,1)*np.clip((r-.78)*7,0,1)*np.clip((g-.42)*6,0,1)        # solo lo dorado y luminoso
    k=im.width/1600; m=Image.fromarray((oro*255).astype(np.uint8)); h=sum(np.asarray(m.filter(ImageFilter.GaussianBlur(s*k))).astype(np.float32)/255*w for s,w in((2.2,.75),(9,1.0),(30,1.3)))
    a=a+(np.array([1,.72,.30],np.float32)*h[...,None])*(1-a*.55); a[...,0]+=oro*.05; a[...,1]+=oro*.10; a[...,2]+=oro*.14
    l=a.mean(2,keepdims=True); a=l+(a-l)*1.13; a=np.clip(a,0,1); a=a+(a*a*(3-2*a)-a)*.42                                 # algo mas de color y de contraste
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
if __name__=='__main__': revelar(sys.argv[1]).save(sys.argv[2],quality=90)
