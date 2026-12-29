// amplia x2 por mosaicos para no llenar la memoria
import {pipeline,env,RawImage} from '@huggingface/transformers'; import sharp from 'sharp'
env.cacheDir='./modelos'; const [,,ent,sal,...n]=process.argv
const p=await pipeline('image-to-image','Xenova/swin2SR-classical-sr-x2-64',{dtype:'q8'})
for(const f of n){const t0=Date.now(); const {data,info}=await sharp(`${ent}/${f}`).removeAlpha().raw().toBuffer({resolveWithObject:true}); const {width:W,height:H}=info,T=200,B=12,out=Buffer.alloc(W*2*H*2*3)
 for(let y=0;y<H;y+=T)for(let x=0;x<W;x+=T){const x0=Math.max(0,x-B),y0=Math.max(0,y-B),x1=Math.min(W,x+T+B),y1=Math.min(H,y+T+B),w=x1-x0,h=y1-y0,q=new Uint8ClampedArray(w*h*3)
  for(let j=0;j<h;j++)for(let i=0;i<w*3;i++)q[j*w*3+i]=data[((y0+j)*W+x0)*3+i]
  const r=await p(new RawImage(q,w,h,3)); const X=Math.min(T,W-x)*2,Y=Math.min(T,H-y)*2,ox=(x-x0)*2,oy=(y-y0)*2
  for(let j=0;j<Y;j++)for(let i=0;i<X*3;i++)out[((y*2+j)*W*2+x*2)*3+i]=r.data[((oy+j)*r.width+ox)*r.channels+i]}
 await sharp(out,{raw:{width:W*2,height:H*2,channels:3}}).jpeg({quality:94}).toFile(`${sal}/${f}`); console.log(f,W*2,H*2,(Date.now()-t0)/1000)}
