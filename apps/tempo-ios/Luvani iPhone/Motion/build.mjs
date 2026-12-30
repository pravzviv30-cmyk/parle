// Original Tempo one-shot artboards, authored with the Rive v7 object format.
// Run "node build.mjs" to regenerate the bundled vector animations, no cloud service.
// Schema: rive-app/rive-runtime/include/rive/generated. Coordinates are design points.
// The space in the centre belongs to the SwiftUI pal. It keeps its own expression
// and identity, including on a miss or in quiet mode.
import {writeFileSync} from 'node:fs';

const uint = n => {
  const bytes=[];
  do {const rest=n>>>7; bytes.push((n&127)|(rest?128:0));n=rest} while(n);
  return Buffer.from(bytes);
};
function value(k,v) {
  if(typeof v === 'string') {
    const s=Buffer.from(v);
    return Buffer.concat([uint(s.length),s]);
  }
  if (k === 37) {const b=Buffer.alloc(4);b.writeUInt32LE(0xff000000+v);return b}
  if([5,51,53,56,57,59,67,68,149,151,236].includes(k)) return uint(v);
  const b=Buffer.alloc(4); b.writeFloatLE(v); return b;
}
const ink=[0x617efb,0x9971f1,0x22bfa6,0xffc936];
function art(name,seconds) {
  const data=[Buffer.from('RIVE'),uint(7),uint(0),uint(0),uint(0)];
  const object=(type,properties={})=>{
    data.push(uint(type));
    for(const [k,v] of Object.entries(properties)) data.push(uint(+k),value(+k,v));
    data.push(uint(0));
  };
  object(23);
  object(1,{4:name,7:336,8:136,236:0});
  let components=0;
  const tracks=[];
  function shape(label,x,y,w,h,angle,color,channels,round=false) {
    const id=++components;
    object(3,{4:label,5:0,13:x,14:y,15:angle,18:0});
    object(round?4:7,{5:id,20:w,21:h,...(round?{}:{31:Math.min(w,h)*.5})});
    object(20,{5:id});
    object(18,{5:id+2,37:color});
    components+=3;
    tracks.push({id,channels});
  }
  function exportScene() {
    const duration=Math.round(seconds*60);
    object(31,{55:name,56:60,57:duration,59:0});
    for(const {id,channels} of tracks) {
      object(25,{51:id});
      for(const [key,points] of Object.entries(channels)) {
        object(26,{53:Number(key)});
        let prev=-1;
        for(const [frame,v] of points) {
          if (!(frame>prev && frame<=duration && Number.isFinite(v))) throw Error(name+" invalid frame "+frame);
          object(30,{67:frame,68:1,70:v});
          prev=frame;
        }
      }
    }
    // One state machine layer, Entry → play once, ending on complete transparency.
    object(53,{55:"Celebrate"}); object(57,{138:"Motion"});
    object(62); object(64); object(63); object(65,{151:3}); object(61,{149:0});
    const bytes=Buffer.concat(data);
    writeFileSync(new URL(name+'.riv',import.meta.url),bytes);
    console.log(name,bytes.length+' bytes',tracks.length+' elements');
  }
  return {shape,exportScene};
}
const scale=(a,s)=>a.map(([f,v])=>[f,v*s]);
function burst(name,level) {
  const {shape,exportScene}=art(name,[.65,1,1.35][level]);
  const count=[3,7,11][level];
  for(const side of [-1,1]) {
    for(let i=0;i<count;i++) {
      const f=2+(i*5+(side>0?1:0))%7;
      const tilt=((i+.37)/count-.5)*2;
      const dx=side*(80+level*16+(i*17)%40)*(1-.17*tilt*tilt);
      const dy=tilt*(44+level*5);
      const roll=side*(i%3===0 ? 2.2: .5);
      const base=Math.PI/2+side*tilt*.9;
      const end=f+[23,36,49][level];
      const pos=(c,d)=>[[0,c+d*.42],[f,c+d*.46],[f+5,c+d*.72],[f+11,c+d*.9],[f+18,c+d*.98],[end,c+d]];
      const ys=pos(66,dy);
      ys[2][1]-=3;ys[3][1]-=5;ys[5][1]+=5+level*5;
      const size=[[0,.02],[f,.2],[f+5,1.12],[f+11,1],[end-4,.54],[end,.05]];
      const dot=i%3===2;
      const color=ink[(i+(side===1?2:0))%3];
      shape('Beat '+side+' '+i,168,68, dot?8:6,dot?8:14+i%3*4,0,color,{
        13:pos(168,dx),14:ys,15:[[0,base],[f+6,base+roll*.14],[end,base+roll]],
        16:scale(size,dot?.9:1),17:size,18:[[0,0],[f,0],[f+3,1],[f+13,1],[end,0]]
      },dot);
    }
    if(level>0) for(let n=0;n<level;n++){
      const f=9+(side===1?3:0)+n*19, y=68-side*(n===0?38:-25);
      const x=168+side*(n===0?91:129);
      const sz=[[0,.02],[f,.02],[f+5,1.35],[f+10,.8],[f+19,1.05],[f+30,.02]];
      for(let j=0;j<2;j++){
        const rot=j*Math.PI/2;
        shape('Glint '+side+' '+n+' '+j,x,y,5,j?16:21,rot,ink[n===0?3:1],{
          15:[[0,rot-.36],[f+7,rot+.08],[f+30,rot+.33]],16:sz,17:sz,
          18:[[0,0],[f,0],[f+3,1],[f+20,1],[f+30,0]]
        });
      }
    }
  }
  exportScene();
}
burst('TempoNote',0);
burst('TempoDay',1);
burst('TempoWeek',2);
