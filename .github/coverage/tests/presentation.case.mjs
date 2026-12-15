import {test} from 'node:test';
import a from 'node:assert/strict';
import {Sound} from '../../../src/audio.ts';
import {Renderer} from '../../../src/render.ts';
import {Simulation} from '../../../src/simulation.ts';
import {WIDTH,HEIGHT} from '../../../src/geometry.ts';

const set=(t,k,v)=>{const p=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});t.after(()=>p?Object.defineProperty(globalThis,k,p):delete globalThis[k]);};
test('rendering scales the backing canvas and draws wrap copies and reduced-motion effects',t=>{
 set(t,'window',{devicePixelRatio:3});
 const log=[];
 let saves=0;
 const c={save:()=>saves++,restore:()=>{a.ok(saves>0);saves--;}};
 for (const name of ['setTransform','scale','fillRect','beginPath','moveTo','lineTo','stroke','arc','fill','translate','rotate','closePath','fillText']) c[name]=(...v)=>{a.ok(v.every((x,i)=>name==='fillText'&&i===0?typeof x==='string':Number.isFinite(x)),name);log.push([name,...v]);};
 c.createRadialGradient=()=>({addColorStop(){}});
 const canvas={getContext:mode=>(a.equal(mode,'2d'),c),getBoundingClientRect:()=>({width:540,height:330})};
 const r=new Renderer(canvas);r.resize();a.deepEqual([canvas.width,canvas.height],[1080,660]);
 window.devicePixelRatio=undefined;r.resize();a.deepEqual([canvas.width,canvas.height],[540,330]);
 window.devicePixelRatio=3;r.resize();
 const state=new Simulation(2,7).snapshot();
 state.pilots[0].x=5;state.pilots[0].y=5;state.pilots[0].thrusting=true;
 state.pilots[1].x=WIDTH-5;state.pilots[1].y=HEIGHT-5;state.pilots[1].grace=0;
 state.threats.push({id:999,x:600,y:400,kind:'raider',angle:1,radius:22,size:1});
 state.threats.push({id:1000,x:620,y:380,kind:'comet',angle:0,radius:13,size:1});
 state.bolts=[{x:8,y:8,owner:state.pilots[0].id,vx:1,vy:2},{x:WIDTH-8,y:30,owner:-1,vx:-1,vy:2},{x:500,y:300,owner:999,vx:0,vy:2}];
 state.effects=[{kind:'burst',x:680,y:440,age:.3,color:'#ff00aa',radius:18},{kind:'pulse',x:300,y:300,age:.2,color:'#fff',radius:22}];
 r.draw(state,.25,false);
 a.deepEqual(log[0],['setTransform',1080/WIDTH,0,0,660/HEIGHT,0,0]);
 const warps=log.filter(x=>x[0]==='translate');
 for(const [x,y] of [[WIDTH,HEIGHT],[-WIDTH,-HEIGHT]])a.ok(warps.some(v=>v[1]===x&&v[2]===y));
 a.ok(log.some(v=>v[0]==='arc'&&v[1]===0&&v[2]===0&&v[3]===2));
 const particles=log.filter(x=>x[0]==='fillRect').length;
 log.length=0;r.draw(state,.25,true);
 a.equal(log.filter(x=>x[0]==='fillRect').length,particles-12);
 a.ok(log.some(v=>v[0]==='arc'&&v[1]===680&&v[2]===440&&v[3]===18));
 log.length=0;r.draw(state,.25,true,true);
 a.ok(log.some(v=>v[0]==='fillText'&&v[1].includes('CORRIDOR CLASS')));
 a.equal(saves,0);
});
test('sound unlock, mute, and different event envelopes are wired correctly',t=>{
 const events=[],tones=[];
 set(t,'AudioContext',class {state='suspended';currentTime=4;destination={};
  resume(){this.state='running';}
  createGain(){return {connect(){},gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}}};}
  createOscillator(){const n={frequency:{setValueAtTime:x=>events.push(x),exponentialRampToValueAtTime:x=>events.push(x)},connect(){},start(){},stop:x=>events.push(x)};tones.push(n);return n;}
 });
 const s=new Sound();
 const emit=kind=>s.play({kind,x:0,y:0});
 emit('shot');a.equal(tones.length,0);s.unlock();emit('shot');emit('hit');emit('won');
 a.deepEqual(tones.map(x=>x.type),['triangle','sawtooth','sine']);
 a.deepEqual(events,[700,180,4.055,90,22,4.38,700,1400,4.6]);
 s.muted=true;emit('lost');a.equal(tones.length,3);
 const original=globalThis.AudioContext;globalThis.AudioContext=class{constructor(){throw Error('unavailable');}};
 const silent=new Sound();a.doesNotThrow(()=>silent.unlock());a.doesNotThrow(()=>silent.play({kind:'shot',x:0,y:0}));
 globalThis.AudioContext=original;
});
