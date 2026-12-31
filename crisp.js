// Low and Medium on phones start with a small picture. While frames stay quick it is drawn
// finer, step by step, up to the screen's own detail; if they slow down it steps back and stays.
export function crisp(apply){
 const steps=[1,1.3,1.7,2.2]
 let at=0,top=steps.length-1,last=0,quick=0,slow=0
 return {
  reset(){at=0;top=steps.length-1;last=quick=slow=0},
  frame(now,ratio){
   const dt=now-last;last=now
   if(dt<=0||dt>120||document.hidden||ratio>=1)return
   quick=quick*.985+(dt<18.6?.015:0);slow=slow*.96+(dt>24?.04:0)
   if(slow>.6&&at){top=--at;quick=slow=0;apply(steps[at])}
   else if(quick>.93&&at<top&&ratio*steps[at+1]<=Math.min(devicePixelRatio,1.45)){quick=slow=0;apply(steps[++at])}
  }
 }
}
