"""Add the mapped path from New Bridge up to Chhomrong below the existing trek.

python extend-trail.py lower-osm.json   (query in REGION.md; run once on the Chhomrong data)
Chainage stays 0 at Chhomrong and runs negative below it, so every place,
interval and save measured from Chhomrong keeps its number."""
import collections,heapq,json,math,sys
from pathlib import Path

load=lambda n:json.loads(Path('data',n).read_text(encoding='utf8'))
def store(n,d): Path('data',n).write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False),encoding='utf8')
route,valley,sites=load('annapurna.json'),load('valley.json'),load('sites.json')
assert route['track'][0][0]==0,'already extended'
lat,lon=route['origin']
xy=lambda p:((p['lon']-lon)*97900,(p['lat']-lat)*110830)
raw=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))['elements']
ways={e['id']:e for e in raw if e['type']=='way'}
place={e['tags'].get('name'):xy(e) for e in raw if e['type']=='node' and 'place' in e.get('tags',{})}
# Shortest mapped path from New Bridge to the first point of the old track.
graph=collections.defaultdict(list)
for e in ways.values():
    if 'highway' not in e['tags']: continue
    line=[xy(p) for p in e['geometry']]
    for a,b in zip(line,line[1:]):
        for u,v in ((a,b),(b,a)): graph[u].append((v,math.dist(a,b),e['id']))
near=lambda p:min(graph,key=lambda q:math.dist(p,q))
start,goal=near(place['New Bridge']),near((0,0))
assert math.dist(goal,(0,0))<1
seen,queue={start:(0,None,None)},[(0,start)]
while queue:
    d,u=heapq.heappop(queue)
    if u==goal: break
    if d>seen[u][0]: continue
    for v,w,way in graph[u]:
        if d+w<seen.get(v,(math.inf,))[0]: seen[v]=(d+w,u,way);heapq.heappush(queue,(d+w,v))
total=seen[goal][0]
track,used,u=[],{},goal
while u:
    d,before,way=seen[u]
    track.append([d-total,*u])
    if way: used.setdefault(way,[]).extend((d-total,seen[before][0]-total))
    u=before
track.reverse()
# Start on a multiple of 8 m, the sampling step of geography.js.
first=math.ceil(track[0][0]/8)*8
i=next(i for i,p in enumerate(track) if p[0]>first)
a,b=track[i-1],track[i];k=(first-a[0])/(b[0]-a[0])
track=[[a[j]+(b[j]-a[j])*k for j in range(3)]]+track[i:-1]
route['track']=[[round(v,2) for v in p] for p in track]+route['track']
jhinu=min(track,key=lambda p:math.dist(p[1:],place['Jhinu Danda']))
route['stops']=[['New Bridge',first,1480],['Jhinu Danda',round(jhinu[0],2),1720]]+route['stops']
spans=sorted([round(min(v)),round(max(v))] for w,v in used.items() if ways[w]['tags'].get('bridge')=='yes')
valley['bridges']+=spans
valley['stairs']+=sorted([round(min(v)),round(max(v))] for w,v in used.items() if ways[w]['tags']['highway']=='steps')
# Long bridges hang across the gorge: ends in metres of chainage, then sag.
route['spans']=[[*s,12] for s in spans if s[1]-s[0]>100]
units=lambda e:[[round(v/8,2) for v in xy(p)] for p in e['geometry']]
gorge=[p for s in route['spans'] for p in track if s[0]<=p[0]<=s[1]]
def add(line): valley['rivers'].append(line)
# Kyumrung Khola under the long bridge, then Modi Khola onward past New Bridge.
kyumrung=units(ways[26787326])
cut=next(i for i,p in enumerate(kyumrung) if all(math.dist(p,(g[1]/8,g[2]/8))<150 for g in gorge))
add(kyumrung[cut:])
add([p for p in units(ways[126758424]) if p[1]>-470])
known={b[2] for b in sites['buildings']}
for e in ways.values():
    if 'building' not in e['tags'] or e['id'] in known: continue
    line=units(e)[:-1];x,s=(round(sum(v)/len(line),3) for v in zip(*line))
    if s<-60 and min(math.dist((x,s),(p[1]/8,p[2]/8)) for p in track)<60: sites['buildings'].append([x,s,e['id']])
store('annapurna.json',route);store('valley.json',valley);store('sites.json',sites)
print('added',round(-first),'m; stops',route['stops'][:3],'spans',route['spans'],'buildings',len(sites['buildings'])-len(known),'rivers',[len(r) for r in valley['rivers']],'stairs',valley['stairs'])
