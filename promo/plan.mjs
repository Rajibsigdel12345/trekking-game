// The trailer on one page: tempo, music, cuts and words. Everything is counted in beats.
export const beat=.6
// Each bar of the music: where it starts, what plays. flute: [beat, length, step of the five-note scale, slide from].
export const bars=[
 {at:0,beats:4,chord:'D',pad:.24,open:700,breath:.25,flute:[[.25,1.5,3,2],[1.75,.5,4],[2.25,1.6,5,4]]},
 {at:4,beats:4,chord:'Bm',pad:.28,open:1000,boom:[0],flute:[[0,.5,4],[.5,.5,3],[1,1.8,2,3],[3,.9,3]],rise:2.6},
 {at:8,beats:4,chord:'D',open:1700,boom:[0,2.5,3],loud:1,groove:.75,flute:[[0,2.4,5,3],[2.5,.5,6],[3,.9,5]],whoosh:[0]},
 {at:12,beats:4,chord:'G',open:1700,boom:[0,2.5],groove:.85,flute:[[0,1.4,4],[1.5,.5,3],[2,1.9,2,3]],whoosh:[2]},
 {at:16,beats:4,chord:'Bm',open:2000,boom:[0,1.5,2,3.5],groove:1,flute:[[0,.9,3],[1,.9,4],[2,1.8,5,4]],whoosh:[0,2]},
 {at:20,beats:4,chord:'A',open:2200,boom:[0,1.5,2,3.5],groove:1,flute:[[0,.5,6],[.5,.5,5],[1,.9,4],[2,1.8,3,4]],whoosh:[2]},
 {at:24,beats:4,chord:'D',open:2400,boom:[0,1.5,2,3.5],groove:1.1,flute:[[0,1.4,7,5],[1.5,.5,6],[2,1.9,5,6]],whoosh:[0,2]},
 {at:28,beats:4,chord:'G',open:2600,boom:[0,1,2,3],loud:1,groove:1.2,flute:[[0,.5,5],[.5,.5,6],[1,.9,7],[2,1.9,8,7]],whoosh:[1,2,3],rise:1.4},
 {at:32,beats:4,chord:'Bm',pad:.26,open:900,boom:[0],breath:.17,flute:[[.5,2.6,4,5]]},
 {at:36,beats:4,chord:'G',pad:.28,open:900,breath:.19,flute:[[0,1.8,5,4],[2,1.8,3,4]],rise:2,whoosh:[2]},
 {at:40,beats:4,chord:'A',open:1900,boom:[0,2,3,3.5],loud:1,groove:.7,flute:[[0,.9,6,5],[1,.9,7],[2,1.9,6,7]],whoosh:[0,2]},
 {at:44,beats:9,chord:'D',pad:.36,open:1500,boom:[0],loud:1.1,breath:.23,flute:[[0,2.4,5,3],[2.5,.5,4],[3,3.4,3,4]]}
]
export const total=53
// [shot, beats, seconds into the shot]
export const cuts=[['dawn',4,.3],['everest',4,.55],['fall',4,.3],['lake',2,.3],['home',2,.3],['bike',2,.6],['moto',2,.5],['horse',2,.5],['bridge',2,1.6],['mules',2,.5],['yaks',2,.6],
 ['tilicho',1,.8],['sanctuary',1,.6],['phutphute',1,1.2],['ridge',1,1],['snow',4,.2],['smoke',2,.2],['stars',2,.2],['danphe',2,1.35],['goats',2,.6],['end',9,0]]
// [first beat, last beat, big, small]
export const words=[
 [.5,3.8,'Walk the Himalaya','of Nepal'],
 [4.2,7.8,'Everest','Base Camp'],
 [8.2,11.8,'Shey Phoksundo','and its great waterfall'],
 [14.1,15.9,'Meet the people','and stay for tea'],
 [16.1,19.8,'Your own way','by bicycle and dirt bike'],
 [20.1,23.8,'On horseback','or on foot'],
 [24.1,27.8,'Mule trains','and yaks with bells'],
 [28.1,31.8,'Nine treks','real mountains'],
 [32.4,35.8,'Your weather','snow stays where it falls'],
 [36.4,39.8,'Your hour','villages light up at night'],
 [40.3,43.7,'Wild Nepal','danphe, jharal and naur']
]
