"""Export the actual widget glyph reliefs as separate, closed glTF meshes."""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from widget_ice_glass import glyph_models, relief


def mesh(geometry):
    mask, z, _, _ = relief(*geometry)
    em = geometry[-1]
    sample = 2
    mask, z = mask[::sample, ::sample], z[::sample, ::sample]
    y, x = np.indices(mask.shape)
    grid = np.arange(mask.size).reshape(mask.shape)
    a, b, c, d = grid[:-1,:-1], grid[:-1,1:], grid[1:,1:], grid[1:,:-1]
    faces = np.concatenate([np.stack([a,d,b],-1),np.stack([b,d,c],-1)]).reshape(-1,3)
    faces = faces[np.all(mask.ravel()[faces],axis=1)]
    ids, indices = np.unique(faces, return_inverse=True)
    faces = indices.reshape(-1,3)
    points = np.column_stack([x.ravel()[ids]*sample, -y.ravel()[ids]*sample, z.ravel()[ids]]) / em
    edges = faces[:,[[0,1],[1,2],[2,0]]].reshape(-1,2)
    _, first, count = np.unique(np.sort(edges,axis=1),axis=0,return_index=True,return_counts=True)
    border = edges[first[count==1]]
    # Relax only the discrete outline of the sampled surface.
    i,j = border.T
    for _ in range(3):
        neighbor_sum = np.zeros_like(points)
        num = np.zeros(len(points))
        np.add.at(neighbor_sum,i,points[j])
        np.add.at(neighbor_sum,j,points[i])
        np.add.at(num,i,1)
        np.add.at(num,j,1)
        ring = num > 0
        points[ring,:2] = .45*points[ring,:2]+.55*neighbor_sum[ring,:2]/num[ring,None]

    n = len(points)
    back = points.copy()
    back[:,2] = -.012 - .16*points[:,2]
    points = np.concatenate([points,back])
    triangles = np.concatenate([faces,faces[:,::-1]+n,np.stack([j,i,i+n],-1),np.stack([j,i+n,j+n],-1)])
    p,q,r = points[triangles].transpose(1,0,2)
    normals = np.zeros_like(points)
    cross = np.cross(q-p,r-p)
    for vertex in triangles.T:
        np.add.at(normals,vertex,cross)
    normals /= np.maximum(1e-9,np.linalg.norm(normals,axis=1)[:,None])
    return points.astype('<f4'),normals.astype('<f4'),triangles.astype('<u4')


def export(path):
    faces = Path(__file__).resolve().parents[1]/'src/assets/fonts/cover-dates'
    profile = 'izna-handle-with-care'
    atlas = json.loads((faces/'painted-widget-glyphs.json').read_bytes())['atlases'][profile]
    binary = bytearray()
    data = {'asset': {'version':'2.0','generator':'RE:DEBUT relief renderer'}, 'scene':0,
            'scenes':[{'nodes':[]}], 'nodes':[], 'meshes':[], 'bufferViews':[], 'accessors':[],
            'extensionsUsed':['KHR_materials_transmission','KHR_materials_ior','KHR_materials_volume'],
            'materials':[{'name':'Ice glass','pbrMetallicRoughness':{'baseColorFactor':[.76,.89,.99,1],
            'metallicFactor':0,'roughnessFactor':.115}, 'extensions':{'KHR_materials_transmission':{'transmissionFactor':.86},
            'KHR_materials_ior':{'ior':1.39},'KHR_materials_volume':{'thicknessFactor':.12,'attenuationDistance':1.8,
            'attenuationColor':[.72,.87,.97]}}}]}

    def buffer(array, target, kind):
        start = len(binary)
        binary.extend(array.tobytes())
        view = len(data['bufferViews'])
        data['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':len(binary)-start,'target':target})
        item = {'bufferView':view, 'componentType':5125 if target==34963 else 5126,
                'count':array.size if kind=='SCALAR' else len(array),'type':kind}
        if kind=='VEC3':
            item.update(min=array.min(axis=0).tolist(),max=array.max(axis=0).tolist())
        data['accessors'].append(item)
        return len(data['accessors'])-1

    for index,(char,_,geometry) in enumerate(glyph_models(faces,profile,atlas)):
        vertices,normals,triangles = mesh(geometry)
        primitive = {'attributes':{'POSITION':buffer(vertices,34962,'VEC3'),'NORMAL':buffer(normals,34962,'VEC3')},
                     'indices':buffer(triangles,34963,'SCALAR'),'material':0}
        data['meshes'].append({'name':char,'primitives':[primitive]})
        data['nodes'].append({'name':'Period' if char=='.' else 'Digit '+char,'mesh':index,
                              'translation':[index%5*.88 if char!='.' else 4.32, -(index//5)*1.04 if char!='.' else -1.04, 0]})
        data['scenes'][0]['nodes'].append(index)
    data['buffers']=[{'byteLength':len(binary)}]
    header=json.dumps(data,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(header)+len(binary))+
                     struct.pack('<I4s',len(header),b'JSON')+header+
                     struct.pack('<I4s',len(binary),b'BIN\0')+binary)


if __name__=='__main__':
    export(Path(sys.argv[1]))
