"""Find a candidate swatch and preview a short, local continuation."""
import argparse
from dataclasses import asdict
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from PIL import Image,ImageOps
import torch
from scipy.ndimage import zoom

from encoder import Dino
from locator import SIDE,locate,render_join

HERE=Path(__file__).resolve().parent
NORMAL_MEAN=np.array([.485,.456,.406],dtype=np.float32)
NORMAL_STD=np.array([.229,.224,.225],dtype=np.float32)


def open_rgb(path):
    with Image.open(path) as raw:
        source=ImageOps.exif_transpose(raw).convert('RGBA')
        layer=Image.new('RGBA',source.size,'white')
        layer.alpha_composite(source)
        return layer.convert('RGB')


def blocked_map(source,model,head):
    image=np.asarray(source.resize((168,168),Image.Resampling.BICUBIC),np.float32)/255
    input_data=((image-NORMAL_MEAN)/NORMAL_STD).transpose(2,0,1)
    with torch.inference_mode():
        tokens=model.tokens(torch.from_numpy(input_data[None]))[0,1:].numpy().astype(np.float16).astype(np.float32)
    tokens/=np.maximum(1e-7,np.linalg.norm(tokens,axis=1,keepdims=True))
    rgb=np.asarray(source.resize((168,168),Image.Resampling.BILINEAR),np.float32)/255
    tiles=rgb.reshape(12,14,12,14,3).transpose(0,2,1,3,4)
    colors=tiles.mean(axis=(2,3))
    contrast=tiles.std(axis=(2,3)).mean(axis=-1)
    variation=np.abs(np.diff(tiles,axis=2)).mean(axis=(2,3,4))+np.abs(np.diff(tiles,axis=3)).mean(axis=(2,3,4))
    delta=np.abs(colors-np.median(colors,axis=(0,1))).mean(axis=2)
    geometry=np.dstack((colors,contrast,variation,delta)).reshape(-1,6).astype(np.float16).astype(np.float32)
    geometry=np.clip((geometry-head['mean'])/head['std'],-4,4)*.11
    coef=np.asarray(head['coeff'],np.float32)
    logits=tokens@coef[:384]+geometry@coef[384:390]+coef[-1]
    p=np.exp(logits-logits.max(1,keepdims=True))
    return zoom((p[:,0]/p.sum(1)).reshape(12,12),SIDE/12,order=1).astype(np.float32)


def allowed(match,rule):
    support=.12 if match.second_copy>=.55 else .10 if match.dx>=SIDE*.22 and match.overlap>.93 else 0
    return match.phase_gain+support>=rule['phase'] and match.danger<=rule['danger'] and match.score>=rule['score']


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cover',type=Path)
    parser.add_argument('--checkpoint',type=Path,required=True)
    parser.add_argument('--side',choices=('left','right'),default='left')
    parser.add_argument('--preview',type=Path)
    args=parser.parse_args()
    head=json.loads((HERE/'role-head.json').read_text(encoding='utf8'))
    with args.checkpoint.open('rb') as src:
        digest=sha256(src.read()).hexdigest()
    if digest!=head['checkpointSha256']:
        parser.error('Use the official DINOv2 ViT-S/14 checkpoint listed in README.md.')
    torch.set_num_threads(4)
    source=open_rgb(args.cover)
    role=blocked_map(source,Dino(args.checkpoint).eval(),head)
    rgb=np.asarray(source.resize((SIDE,SIDE),Image.Resampling.LANCZOS),np.float32)/255
    right=args.side=='right'
    if right:
        rgb,role=rgb[:,::-1],role[:,::-1]
    results=locate(rgb,role,guard=lambda match:allowed(match,head['gate']))
    candidates=[]
    for match in results:
        x,y,w,h=match.location()
        x=SIDE-x-w if right else x
        candidates.append(dict(box=[x/SIDE,y/SIDE,w/SIDE,h/SIDE],**asdict(match)))
    if args.preview and results:
        preview=render_join(rgb,results[0]); preview=preview[:,::-1] if right else preview
        Image.fromarray((preview*255+.5).astype(np.uint8)).save(args.preview)
    print(json.dumps(dict(side=args.side,mode='local-preview' if results else 'preserve',candidates=candidates),indent=2))


if __name__=='__main__':
    main()
