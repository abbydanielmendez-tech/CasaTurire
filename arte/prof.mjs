import {pipeline,env,RawImage} from '@huggingface/transformers'; import sharp from 'sharp'; import fs from 'fs'
env.cacheDir='./modelos'; const [,,ent,sal,...n]=process.argv
const p=await pipeline('depth-estimation','onnx-community/depth-anything-v2-small',{dtype:'fp32'})
for(const f of n){const t=Date.now(); const r=await p(await RawImage.read(`${ent}/${f}`)); const d=r.depth
 await sharp(Buffer.from(d.data),{raw:{width:d.width,height:d.height,channels:d.channels}}).resize(1024).toColourspace('b-w').png().toFile(`${sal}/${f.replace(/\.\w+$/,'')}.png`); console.log(f,d.width,d.height,(Date.now()-t)/1000)}
