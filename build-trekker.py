"""Makes the light copy of the trekker that players download.
   python build-trekker.py     character_new.glb (the full model) -> trekker.glb
Nothing of the shape changes. Pictures shrink from 4096 dots a side, which take 260 MB of a phone's graphics memory,
and only the animations that player-model.js plays stay in the file."""
import io,json,struct
from PIL import Image

KEEP={'Walking','Running'}
SIZE={'baseColorTexture':(2048,90),'normalTexture':(2048,90),'metallicRoughnessTexture':(1024,88)}

data=open('character_new.glb','rb').read()
length=struct.unpack('<I',data[12:16])[0];doc=json.loads(data[20:20+length]);start=20+length+8
def view(i):
    v=doc['bufferViews'][i];o=start+v.get('byteOffset',0);return data[o:o+v['byteLength']]

# What each picture is for decides its size.
role={}
for m in doc['materials']:
    for k,t in {**m,**m.get('pbrMetallicRoughness',{})}.items():
        if k.endswith('Texture'):role[doc['textures'][t['index']]['source']]=k
pictures={}
for i,image in enumerate(doc['images']):
    side,quality=SIZE[role[i]];p=Image.open(io.BytesIO(view(image['bufferView']))).convert('RGB');p=p.resize((side,side),Image.LANCZOS)
    out=io.BytesIO();p.save(out,'JPEG',quality=quality,subsampling=0 if role[i]=='normalTexture' else 2,optimize=True,progressive=True);pictures[image['bufferView']]=out.getvalue()

doc['animations']=[a for a in doc['animations'] if a['name'] in KEEP]
assert {a['name'] for a in doc['animations']}==KEEP
# Only accessors and views that are still in use.
used=set()
for m in doc['meshes']:
    for p in m['primitives']:used|={*p['attributes'].values(),p['indices'],*(a for t in p.get('targets',[]) for a in t.values())}
for s in doc.get('skins',[]):used.add(s['inverseBindMatrices'])
for a in doc['animations']:
    for s in a['samplers']:used|={s['input'],s['output']}
order=sorted(used);place={a:i for i,a in enumerate(order)};accessors=[doc['accessors'][a] for a in order]
assert not any('sparse' in a for a in accessors)
views=sorted({a['bufferView'] for a in accessors}|set(pictures));moved={v:i for i,v in enumerate(views)};body=b'';fresh=[]
for v in views:
    b=pictures.get(v) or view(v);body+=b'\0'*(-len(body)%4);old=doc['bufferViews'][v]
    fresh.append({**{k:w for k,w in old.items() if k not in('byteOffset','byteLength')},'byteOffset':len(body),'byteLength':len(b)});body+=b
body+=b'\0'*(-len(body)%4)
for a in accessors:a['bufferView']=moved[a['bufferView']]
for m in doc['meshes']:
    for p in m['primitives']:
        p['attributes']={k:place[a] for k,a in p['attributes'].items()};p['indices']=place[p['indices']]
        if 'targets' in p:p['targets']=[{k:place[a] for k,a in t.items()} for t in p['targets']]
for s in doc.get('skins',[]):s['inverseBindMatrices']=place[s['inverseBindMatrices']]
for a in doc['animations']:
    for s in a['samplers']:s['input']=place[s['input']];s['output']=place[s['output']]
for image in doc['images']:image['bufferView']=moved[image['bufferView']];image['mimeType']='image/jpeg'
doc['accessors']=accessors;doc['bufferViews']=fresh;doc['buffers']=[{'byteLength':len(body)}]
text=json.dumps(doc,separators=(',',':')).encode();text+=b' '*(-len(text)%4)
glb=struct.pack('<4sII',b'glTF',2,12+8+len(text)+8+len(body))+struct.pack('<I4s',len(text),b'JSON')+text+struct.pack('<I4s',len(body),b'BIN\0')+body
open('trekker.glb','wb').write(glb);print(f'trekker.glb {len(glb)/1e6:.2f} MB, was {len(data)/1e6:.2f} MB')
