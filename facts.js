// The real treks behind the game: for planning a walk in Nepal, not for the shortened trails one plays.
// Every number has a source that was read on the day below. Distances that say "on the map" were measured along the
// paths of OpenStreetMap; the legs walked will be longer, because a map knows no bends smaller than a few metres.
export const checked='1 January 2027'
const board='https://ntb.gov.np/plan-your-trip/before-you-come/',voyage='https://en.wikivoyage.org/wiki/',pedia='https://en.wikipedia.org/wiki/'
const from={
 fees:['Nepal Tourism Board: park entry fees',board+'park-entry-fees'],
 tims:['Nepal Tourism Board: TIMS card',board+'tims-card'],
 areas:['Nepal Tourism Board: trekking permits',board+'trekking-permit'],
 map:['OpenStreetMap','https://www.openstreetmap.org/copyright'],
 treks:['Wikivoyage: Trekking in Nepal',voyage+'Trekking_in_Nepal']
}
const park=(name,saarc)=>`${name}: NPR 3,000 for each person and entry. SAARC citizens NPR ${saarc}, Nepali citizens NPR 100, children under 10 free.`
const tims='TIMS card: NPR 2,000, SAARC citizens NPR 1,000. A registered trekking agency gets it for you. Visitors from abroad must walk with a licensed guide on this route.'
const abc={
 days:'5 to 7 days from Phedi, near Pokhara',high:'Annapurna Base Camp, about 4,130 m',
 season:'October and November, March to May',hard:'Moderate: thousands of stone steps, and a base camp high enough for altitude sickness.',
 permits:[park('Annapurna Conservation Area','1,000'),tims],
 from:[from.fees,from.tims,from.map,['Wikivoyage: Annapurna Sanctuary trek',voyage+'Annapurna_Sanctuary_trek']]
}
export const facts={
 classic:{...abc,distance:'About 24 km one way from New Bridge, on the map'},
 south:{...abc,distance:'About 22 km one way from Jhinu Danda, on the map'},
 north:{
  distance:'About 22 km one way from Humkhola, where the jeep road ends',days:'About a week from Pokhara and back',high:'North Annapurna Base Camp, about 4,190 m',
  season:'Autumn and spring',hard:'Hard: few lodges, a wild path and a quick climb to altitude.',
  permits:[park('Annapurna Conservation Area','1,000'),'This route is not on the Tourism Board’s list of treks that need a guide and a TIMS card. Ask the conservation office before you go.'],
  from:[from.fees,from.tims,['Nepal News: Annapurna North Base Camp','https://english.nepalnews.com/s/travel-tourism/annapurna-north-base-camp-the-lessexplored-trekking-route-is-safe-and-unique/'],['The Longest Way Home: trek guide','https://www.thelongestwayhome.com/travel-resources/trekking/annapurna-north-base-camp-trek.html']]
 },
 tilicho:{
  distance:'About 15 km one way from Khangsar, on the map',days:'2 to 3 days from Manang and back',high:'Tilicho Lake, 4,919 m',
  season:'September to November, March to May',hard:'Hard: thin air, and a path across landslide slopes on the way.',
  permits:[park('Annapurna Conservation Area','1,000'),tims],
  from:[from.fees,from.tims,from.map,from.treks,['Wikivoyage: Annapurna Circuit',voyage+'Annapurna_Circuit'],['Wikipedia: Tilicho Lake',pedia+'Tilicho_Lake']]
 },
 ebc:{
  distance:'About 52 km one way from Lukla, on the map',days:'12 to 14 days from Kathmandu and back',high:'Everest Base Camp, 5,364 m',
  season:'March to mid-May, September to mid-November',hard:'Hard: no climbing, but more than a week in thin air. Take the rest days.',
  permits:[park('Sagarmatha National Park','1,500'),tims,'The local municipality, Khumbu Pasang Lhamu, also collects a fee. Newspapers name NPR 2,000 and some agencies NPR 3,000, so ask in Lukla.'],
  from:[from.fees,from.tims,from.map,['Wikivoyage: Everest Base Camp trek',voyage+'Everest_Base_Camp_Trek'],['Kathmandu Post: fee in the Everest region','https://kathmandupost.com/money/2017/10/05/rural-municipality-starts-collecting-tourism-fee-in-everest-region']]
 },
 mardi:{
  distance:'About 23 km one way from Australian Camp, on the map',days:'4 to 7 days',high:'Mardi Himal Base Camp, about 4,500 m',
  season:'September to November, March to May',hard:'Moderate: a short trek, but steep, and up to 4,500 m in a few days.',
  permits:[park('Annapurna Conservation Area','1,000'),tims],
  from:[from.fees,from.tims,from.map,from.treks,['Wikipedia: Mardi Himal',pedia+'Mardi_Himal']]
 },
 manaslu:{
  distance:'About 71 km one way from Jagat to the pass, on the map. The whole circuit is about 177 km.',days:'14 to 21 days for the circuit',high:'Larke Pass, 5,106 m',
  season:'Autumn and spring. Snow can close the pass in winter.',hard:'Very hard: long, far from roads, and over a pass above 5,000 m.',
  permits:['Restricted area permit: USD 100 for the first week and USD 15 for each day after it, September to November. USD 75 and USD 10, December to August. Only through a registered agency.',park('Manaslu Conservation Area','1,000'),tims],
  from:[from.areas,from.fees,from.tims,from.map,from.treks,['Wikipedia: Larkya La',pedia+'Larkya_La']]
 },
 phoksundo:{
  distance:'About 34 km one way from Dunai, on the map',days:'2 to 3 days from Dunai to Ringmo, 7 to 13 days with the flights',high:'Shey Phoksundo Lake, 3,612 m',
  season:'Spring and autumn',hard:'Moderate: no great height, but far from everything, with simple lodges.',
  permits:['Restricted area permit for Lower Dolpa: USD 20 for the first week, USD 5 for each week after it. Only through a registered agency.',park('Shey Phoksundo National Park','1,500'),tims],
  from:[from.areas,from.fees,from.tims,from.map,['Wikipedia: Phoksundo Lake',pedia+'Phoksundo_Lake'],['Altitude Himalaya: Shey Phoksundo Lake','https://altitudehimalaya.com/blog/shey-phoksundo-lake-of-nepal']]
 },
 langtang:{
  distance:'About 28 km one way from Syabrubesi to Kyanjin Gompa, on the map',days:'7 to 10 days from Kathmandu and back',high:'Kyanjin Ri, about 4,600 to 4,770 m: maps do not agree',
  season:'Autumn is best, spring has the flowers',hard:'Moderate: lodges all the way, and a steep last climb in thin air.',
  permits:[park('Langtang National Park','1,500'),tims],
  note:'Floods did great damage in Rasuwa in August 2026. Ask about the road and the path before you go.',
  from:[from.fees,from.tims,from.map,['Wikivoyage: Langtang National Park',voyage+'Langtang_National_Park'],['Rough Guides: trekking in Nepal','https://www.roughguides.com/nepal/trekking/']]
 }
}
// The card, as words for the menus and for the page one can read without the game.
export function factCard(id){
 const f=facts[id]
 return '<span class="facts"><b>For a real trek in Nepal</b><small>The trail in the game is shortened. These are the numbers of the real one.</small><dl>'+
  [['Distance',f.distance],['Time',f.days],['Highest point',f.high],['Best season',f.season],['How hard',f.hard]].map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')+
  `<dt>Permits</dt><dd><ul>${f.permits.map(p=>`<li>${p}</li>`).join('')}</ul></dd></dl>`+(f.note?`<em>${f.note}</em>`:'')+
  `<em>Check before you travel: fees and rules change. We read them on ${checked}. How hard is our own opinion.</em>`+
  `<small>Sources: ${f.from.map(([name,url])=>`<a href="${url}" target="_blank" rel="noopener">${name}</a>`).join(' · ')}</small></span>`
}
