"""Select a learned five-way head on validation and compare it on a frozen source holdout."""
import json
from pathlib import Path
import argparse
import numpy as np

here=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--large',action='store_true')
parser.add_argument('--manifest',type=Path,default=here/'world-features.json')
parser.add_argument('--output',type=Path,default=here)
parser.add_argument('--locked',type=Path,help='Use an existing evaluation configuration for a data-only comparison')
parser.add_argument('--trace',type=Path,help='Write real training checkpoints for a locked run')
parser.add_argument('--snapshot',type=Path,help='Read a frozen feature file instead of the image cache')
parser.add_argument('--write-snapshot',type=Path,help='Save portable features and provenance without image pixels')
args=parser.parse_args()
args.output.mkdir(exist_ok=True,parents=True)
locked=json.loads(args.locked.read_text(encoding='utf8'))['chosen'] if args.locked else None
if args.trace and not locked:
    parser.error('--trace requires --locked so one optimizer path is recorded')
names=['solid','periodic','irregular','landscape','mixed']
kind='-large' if args.large else ''
if args.snapshot:
    with np.load(args.snapshot,allow_pickle=False) as archive:
        rows=json.loads(archive['rows'].item())
        inputs=archive['vectors']
        if archive['backbone'].item()!=kind:
            parser.error('Snapshot was extracted by a different backbone')
else:
    rows=json.loads(args.manifest.read_text(encoding='utf8'))
    inputs=np.stack([np.load(here/('vision-cache'+kind)/(r['cache']+'.npy')) for r in rows])
if args.write_snapshot:
    fields=('id','label','split','augmentation','features','legacy','votes','title','artist','source')
    portable=[{key:row[key] for key in fields if key in row} for row in rows]
    np.savez_compressed(args.write_snapshot, rows=json.dumps(portable,ensure_ascii=False), vectors=inputs, backbone=kind)
labels=np.array([names.index(r['label']) for r in rows])
train=np.array([r['split']=='train' for r in rows])
val=np.array([r['split']=='validation' for r in rows])
test=np.array([r['split']=='test' for r in rows])
vecs=inputs.astype('float64')
vecs=vecs/np.maximum(np.linalg.norm(vecs,axis=1,keepdims=True),1e-8)
geometry=np.array([r['features'] for r in rows])
mean=geometry[train].mean(axis=0)
std=np.maximum(.04,geometry[train].std(axis=0))
geometry=np.clip((geometry-mean)/std,-4,4)
legacy=np.array([names.index(r['legacy']) for r in rows])
votes=np.array([r['votes'] for r in rows])
pattern=np.array([r['features'][3] for r in rows])
strengths=(0,.05,.11,.19,.28)
trace=[]

def scores(z):
    values=np.exp(z-z.max(axis=1,keepdims=True))
    return values/values.sum(axis=1,keepdims=True)

def metrics(which,pred):
    wanted=labels[which]
    values=pred[which]
    grid=np.zeros((len(names),len(names)),dtype=int)
    np.add.at(grid,(wanted,values),1)
    fs=2*grid.diagonal()/np.maximum(1,grid.sum(axis=0)+grid.sum(axis=1))
    valid=grid.sum(axis=1)>0
    return {'accuracy':float(np.mean(wanted==values)),'macroF1':float(fs[valid].mean()),
            'perClass':[[int(c),int(n)] for c,n in zip(grid.diagonal(),grid.sum(axis=1))],
            'matrix':grid.tolist(),'total':len(wanted),'correct':int(grid.trace())}

def fit(matrix, penalty, exponent):
    x,y=matrix[train],labels[train]
    truth=np.eye(len(names))[y]
    weight=np.bincount(y,minlength=len(names))[y].astype(float)**(-exponent)
    weight*=np.array([.42 if row.get('augmentation') else 1.0 for row in rows])[train]
    weight/=weight.sum()
    w=np.zeros((x.shape[1],len(names)))
    for i in range(280):
        err=(scores(x@w)-truth)*weight[:,None]
        reg=w*penalty
        reg[-1]=0
        w-= (.85 if i<140 else .50)*(x.T@err+reg)
        step=i+1
        if args.trace and (step==1 or step%10==0):
            probabilities=scores(matrix@w)
            prediction=material_for(probabilities,locked['geometryPolicy'])
            val_f1=metrics(val&(labels!=4),prediction)['macroF1']
            train_loss=-np.log(np.maximum(probabilities[train,labels[train]],1e-12)).mean()
            trace.append({'step':step,'validationMacroF1':val_f1,'trainCrossEntropy':float(train_loss)})
            print(f'update {step:>3}/280  train_cross_entropy={train_loss:.6f}  validation_macro_f1={val_f1:.6f}',flush=True)
    return w

def material_for(prob,policy):
    pred=prob.argmax(axis=1)
    if policy:
        allow=pred!=3
        if policy==2:
            allow=allow&(prob[:,3]<.29)
        repeats=(votes[:,2]>=4)
        if policy==3:
            repeats=repeats | ((votes[:,2]>=2)&(pattern>=.74))
        pred=np.where(allow & (votes[:,0]>=6) & (votes[:,1]>=3),0,pred)
        pred=np.where(allow & repeats & (votes[:,0]<6),1,pred)
    return pred

best=None
for strength in [locked['featuresScale']] if locked else strengths:
    x=np.column_stack([vecs,geometry*strength,np.ones(len(rows))])
    for decay in [locked['penalty']] if locked else (.0008,.003,.012,.04):
        for exponent in [locked['classWeightExponent']] if locked else (.15,.45,.7):
            weights=fit(x,decay,exponent)
            p=scores(x@weights)
            for policy in [locked['geometryPolicy']] if locked else (0,1,2,3):
                chosen=material_for(p,policy)
                metric=metrics(val,chosen)
                cand=(metric['macroF1'],metric['accuracy'], -policy,-decay)
                if best is None or cand>best[0]:
                    best=(cand,strength,decay,exponent,policy,weights,p)
_,strength,decay,exponent,policy,weights,p=best
prediction=material_for(p,policy)
raw_scores=p
log_scores=np.log(np.maximum(p,1e-12))
index=np.flatnonzero(val)
def loss_for(temp):
    calibrated=scores(log_scores/temp)
    return -np.log(np.maximum(calibrated[index,labels[index]],1e-12)).mean()
temperature=locked['temperature'] if locked else min((.18,.25,.35,.45,.6,.8,1,1.3,1.7),key=loss_for)
calibrated=scores(log_scores/temperature)
margin=np.sort(calibrated,axis=1)[:,-1]-np.sort(calibrated,axis=1)[:,-2]
alternatives=[]
for cutoff in (.04,.08,.12,.20,.28,.35):
    for minimum in (.32,.40,.48,.55,.62):
        subset=val&(calibrated.max(axis=1)>=minimum)&(margin>=cutoff)&(prediction!=4)
        correct=sum(prediction[subset]==labels[subset])
        count=int(subset.sum())
        if count>=max(7,int(val.sum()*.42)):
            alternatives.append((correct/max(1,count),count,-cutoff,-minimum))
review_margin,review_score=(-max(alternatives)[2],-max(alternatives)[3]) if alternatives else (.04,.32)
if locked:
    review_margin,review_score=locked['reviewMargin'],locked['reviewScore']
sure=(calibrated.max(axis=1)>=review_score)&(margin>=review_margin)&(prediction!=4)
def review_stats(split):
    active=split&sure
    return dict(scoresAboveThreshold=int(active.sum()), correct=int(np.sum(prediction[active]==labels[active])),
                total=int(split.sum()))

only_four=(labels!=4)
report={
    'labels':names,'trainOriginals':sum(r['split']=='train' and not r.get('augmentation') for r in rows),
    'trainAugmentations':sum(bool(r.get('augmentation')) for r in rows),'valOriginals':int(val.sum()),
    'chosen':{'featuresScale':strength,'penalty':decay,'classWeightExponent':exponent,'geometryPolicy':policy,
              'temperature':temperature,'reviewMargin':review_margin,'reviewScore':review_score},
    'oldValidationFour':metrics(val&only_four,legacy),'newValidationFour':metrics(val&only_four,prediction),
    'oldHoldoutFour':metrics(test&only_four,legacy),'newHoldoutFour':metrics(test&only_four,prediction),
    'newHoldoutIncludingMixed':metrics(test,prediction),'validationRecommendations':review_stats(val),
    'holdoutRecommendations':review_stats(test),
    'holdoutDetail':[dict(id=r['id'],title=r.get('title'),artist=r.get('artist'),source=r.get('source'),
                         expected=r['label'],old=r['legacy'],new=names[prediction[i]],needsReview=not bool(sure[i]))
                      for i,r in enumerate(rows) if test[i]],
}
artifact=dict(labels=names,geometryMean=mean.tolist(),geometryStd=std.tolist(),geometryScale=strength,
              geometryPolicy=policy,reviewMargin=review_margin,reviewScore=review_score,temperature=temperature,
              weights=np.around(weights[:-1],8).tolist(),
              bias=np.around(weights[-1],8).tolist())
(args.output/('transfer-model'+kind+'.json')).write_text(json.dumps(artifact,separators=(',',':')),encoding='utf8')
(args.output/('transfer-evaluation'+kind+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
if args.trace:
    args.trace.write_text(json.dumps(trace,indent=2)+'\n',encoding='utf8')
for k in report:
    if k not in ('labels','holdoutDetail'):
        print(k,report[k])
