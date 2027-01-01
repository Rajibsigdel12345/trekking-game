// The trekker's headlamp. It comes on by itself when it gets dark; K switches it for as long as the dark lasts.
import {SpotLight,Vector3} from 'three'
export function headlamp(scene,camera){
 const beam=new SpotLight(0xffe9c8,0,52,.74,1,1.25),ahead=new Vector3()
 scene.add(beam,beam.target)
 let wish=null,was=false,glow=0
 return {
  get on(){return glow>.5},beam,
  key(dark){wish=!(wish??dark);return wish},
  step(dt,dark,hero,yaw,pitch,firstPerson){
   if(dark!==was){was=dark;wish=null}
   glow+=((wish??dark?1:0)-glow)*Math.min(1,dt*9)
   beam.intensity=glow<.01?0:glow*(dark?26:9)
   if(!beam.intensity)return
   const {x,y,z}=hero.root.position
   // It sits on the forehead and looks where the trekker looks: a little down, to the path.
   beam.position.set(x+.16*Math.sin(yaw),y+1.72,z-.16*Math.cos(yaw))
   const down=firstPerson?Math.max(-.7,Math.min(.6,-pitch)):-.13-Math.max(0,pitch-.1)*.5
   ahead.set(Math.sin(yaw)*Math.cos(down),Math.sin(down),-Math.cos(yaw)*Math.cos(down))
   beam.target.position.copy(beam.position).addScaledVector(ahead,10);beam.target.updateMatrixWorld()
  }
 }
}
