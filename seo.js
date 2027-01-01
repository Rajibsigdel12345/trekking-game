// What the page says about itself to search engines, shared links and the browser tab. index.html already holds the
// general words for readers that run no scripts; here each trek gets its own.
import {createElement as h} from 'react'
import {createRoot} from 'react-dom/client'
import {Helmet} from 'react-helmet'

export function describe(id,{name,about},ids){
 const site=location.origin,url=site+'/?trail='+id,title=name+' | TrekQuest, a 3D Himalaya trekking game'
 const text='Walk '+name+' in 3D, free in your browser. '+about+'. Real mountains, weather you choose, rides, dogs, and people who greet you in Nepali.'
 const image=site+'/social.jpg'
 const facts={'@context':'https://schema.org','@type':'VideoGame',name:'TrekQuest',url:site+'/',image,description:text,genre:['Adventure','Simulation'],gamePlatform:'Web browser',applicationCategory:'Game',operatingSystem:'Any',playMode:'SinglePlayer',inLanguage:['en','ne'],offers:{'@type':'Offer',price:'0',priceCurrency:'NPR'},contentLocation:{'@type':'Place',name:'Nepal Himalaya'}}
 const place=document.createElement('div');place.hidden=true;document.body.append(place)
 createRoot(place).render(h(Helmet,null,
  h('title',null,title),
  h('meta',{name:'description',content:text}),
  h('link',{rel:'canonical',href:url}),
  h('meta',{property:'og:title',content:title}),h('meta',{property:'og:description',content:text}),h('meta',{property:'og:url',content:url}),h('meta',{property:'og:image',content:image}),
  h('meta',{name:'twitter:title',content:title}),h('meta',{name:'twitter:description',content:text}),h('meta',{name:'twitter:image',content:image}),
  h('script',{type:'application/ld+json'},JSON.stringify(facts))))
}
