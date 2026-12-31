// Quiet moments on the trail: sitting down, drinking from the bottle, petting a dog.
import {MathUtils as M} from 'three'
const ease=v=>v*v*(3-2*v)

export function moments(hero,onDrink){
 let seat=0,sit=false,drink=0,swallow=null,friend=null,stroke=0,left=0,queued=0
 return {
  // How far down the trekker is, 0 standing to 1 on the ground.
  get down(){return ease(seat)},
  get sitting(){return sit},
  get drinking(){return drink>0||queued>0},
  get friend(){return friend},
  sit(on=!sit){sit=on;if(on)friend=null;return sit},
  // done runs when the water is swallowed. wait gives the trekker time to sit first.
  drink(done,wait=0){if(drink>0||queued>0)return false;friend=null;swallow=done;queued=Math.max(wait,1e-3);return true},
  pet(d){friend=d;left=5.2;sit=false},
  // Walking off ends whatever was going on.
  stop(){sit=false;friend=null;queued=0;if(drink>0&&drink<.5){swallow=null}},
  reset(){seat=drink=stroke=queued=0;sit=false;friend=swallow=null},
  update(dt,ready){
   seat=M.clamp(seat+(sit?dt/1.5:-dt/.75),0,1)
   if(queued>0){queued-=dt;if(queued<=0){queued=0;drink=1e-4;onDrink?.()}}
   else if(drink>0){
    const cut=!swallow&&swallow!==undefined&&drink<.5
    drink+=dt/(seat>.5?4.2:3.6)*(cut?2.5:1)
    if(drink>=.5&&swallow){swallow();swallow=undefined}
    if(drink>=1)drink=0
   }
   stroke=M.clamp(stroke+(friend&&ready?dt/.55:-dt/.45),0,1)
   if(friend&&ready){left-=dt;if(left<=0)friend=null}
  },
  // Pose the trekker on top of the standing pose.
  apply(time,head){
   if(seat<=0&&drink<=0&&stroke<=0){hero.flask.visible=false;return}
   hero.settle(seat,drink,time)
   if(stroke>0&&head)hero.reach(stroke,head,time)
  }
 }
}
