// Which copies of the pictures are loaded (build-pictures.py makes them): small ones on phones and on Low, which need a
// quarter of the graphics memory, full ones otherwise. A browser that cannot read AVIF gets the originals.
import {DefaultLoadingManager} from 'three'
const tiny='data:image/avif;base64,'+'AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIAAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKG1kYXQSAAoIGAAGiAhoNCAyEhrHh4XhzDDDAoAAAJA1jjx+3A=='
let set=''
export const small=()=>set==='small'
export async function pictures(light){
 const reads=await new Promise(done=>{const i=new Image();i.onload=()=>done(i.width===1);i.onerror=()=>done(false);i.src=tiny})
 set=light?'small':'full'
 if(reads)DefaultLoadingManager.setURLModifier(url=>/^(?:data|blob):/.test(url)?url:url.replace(/^(?:https?:\/\/[^/]+)?\/((?:trail\/models\/\.\.\/|trail\/)textures|pbr|land)\/([\w-]+)\.(?:jpg|png)$/,(_,folder,name)=>`/pics/${set}/${folder.replace('models/../','')}/${name}.avif`))
}
