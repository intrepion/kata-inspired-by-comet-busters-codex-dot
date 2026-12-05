import {test} from 'node:test';
import a from 'node:assert/strict';
test('hangar, preferences, flight focus and interruption behave through the entry point',async t=>{
 let focused,frame,draws=0,now=10;const saved=[];
 const c={createRadialGradient:()=>({addColorStop(){}})};
 for(const k of ['save','restore','setTransform','scale','fillRect','beginPath','moveTo','lineTo','stroke','arc','fill','translate','rotate','closePath','fillText'])c[k]=()=>{if(k==='setTransform')draws++;};
 class El{
  events=new Map();classes=new Set();dataset={};attrs={};hidden=false;
  classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};
  constructor(id,interactive=false){this.id=id;this.interactive=interactive;}
  addEventListener(k,v){this.events.set(k,v);}
  emit(k,v={}){this.events.get(k)?.(v);}
  setAttribute(k,v){this.attrs[k]=v;}
  closest(){return this.interactive?this:null;}
  focus(){focused=this.id;}
  showModal(){this.open=true;}
  close(){this.open=false;this.emit('close');}
  getBoundingClientRect(){return {width:550,height:340};}
  getContext(k){a.equal(k,'2d');return c;}
  setPointerCapture(id){this.pointer=id;}
 }
 const app=new El('app');const ids=new Map();
 const get=k=>{a.match(app.innerHTML,new RegExp('id="'+k+'"'));if(!ids.has(k))ids.set(k,new El(k,['pause','continue','mute','motion'].includes(k)));return ids.get(k);};
 const win=new El('window');win.devicePixelRatio=2;const doc=new El('document');
 const touch=new El('touch',true);touch.dataset.action='thrust';
 doc.querySelector=q=>{a.equal(q,'#app');return app;};doc.querySelectorAll=q=>{a.equal(q,'[data-action]');return [touch];};
 doc.getElementById=get;doc.body=new El('body');doc.documentElement=new El('html');
 const put=(k,v)=>{const p=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});t.after(()=>p?Object.defineProperty(globalThis,k,p):delete globalThis[k]);};
 put('document',doc);put('window',win);put('Element',El);put('matchMedia',()=>({matches:true}));
 put('ResizeObserver',class {observe(canvas){a.equal(canvas.id,'space');}});
 put('requestAnimationFrame',cb=>{frame=cb;});
 put('crypto',{getRandomValues:a=>(a[0]=233,a)});
 put('localStorage',{getItem:k=>{a.equal(k,'vesper-breakers-v1');return null;},setItem:(k,v)=>{a.equal(k,'vesper-breakers-v1');saved.push(JSON.parse(v));}});
 const tick=()=>{now+=35;frame(now);};
 const click=id=>get(id).onclick();
 const key=(code,target=get('space'),repeat=false)=>{let used=false;win.emit('keydown',{code,target,repeat,preventDefault(){used=true;}});return used;};
 await import('../../../src/main.ts');
 a.equal(doc.body.dataset.screen,'hangar');a.equal(get('motion').textContent,'Motion reduced');
 tick();a.equal(draws,1);
 a.equal(key('KeyP'),false,'the pause key does not open a flight from the hangar');
 touch.emit('pointerdown',{pointerId:5,preventDefault(){throw Error('hangar touch should be ignored');}});
 doc.hidden=false;doc.emit('visibilitychange');a.equal(doc.body.dataset.screen,'hangar');
 click('motion');a.equal(saved.at(-1).reduced,false);
 click('mute');a.equal(saved.at(-1).muted,true);
 click('solo');tick();a.equal(doc.body.dataset.mode,'1');a.equal(focused,'space');a.match(get('sector').textContent,/SECTOR 01/);
 a.equal(key('Space',get('pause')),false);a.equal(key('KeyW'),true);
 touch.emit('pointerdown',{pointerId:3,preventDefault(){}});a.equal(touch.pointer,3);a.ok(touch.classes.has('pressed'));
 touch.emit('lostpointercapture',{pointerId:3});a.ok(!touch.classes.has('pressed'));
 win.emit('keyup',{code:'KeyW'});
 a.equal(key('Escape',get('space'),true),true);a.equal(doc.body.dataset.screen,'flight');
 win.emit('blur');a.equal(doc.body.dataset.screen,'paused');a.equal(focused,'continue');
 click('continue');a.equal(focused,'space');
 click('manual');a.equal(get('help').open,true);a.equal(key('Escape'),false);
 click('close-help');a.equal(get('help').open,false);a.equal(key('KeyP'),true);a.equal(doc.body.dataset.screen,'flight');
 doc.hidden=true;doc.emit('visibilitychange');a.equal(doc.body.dataset.screen,'paused');
 click('return');a.equal(focused,'solo');a.equal(doc.body.dataset.screen,'hangar');
 click('coop');tick();a.equal(doc.body.dataset.mode,'2');a.match(get('pilots').innerHTML,/COPPER/);
 touch.emit('pointerdown',{pointerId:6,preventDefault(){throw Error('co-op ignores single-player touch controls');}});
 a.equal(touch.classes.has('pressed'),false);
 for(let i=0;i<125;i++)tick();
 a.equal(doc.body.dataset.screen,'flight');
 a.equal(get('countdown').hidden,true);
 a.equal(key('F1'),false);
 for(const code of ['ArrowLeft','ArrowUp','ArrowDown','Slash','Enter','Comma','Period','KeyA','KeyS','KeyF','ShiftLeft','KeyQ','KeyE']){
  a.equal(key(code),true,code);tick();win.emit('keyup',{code});
 }
 a.match(get('pilots').innerHTML,/MINT.*COPPER/);
 doc.emit('focusin',{target:get('pause')});
 a.equal(key('KeyW',get('pause')),false);
 a.equal(key('Escape'),true);a.equal(doc.body.dataset.screen,'paused');
 a.equal(key('KeyP'),true);a.equal(doc.body.dataset.screen,'flight');
 click('return');click('tournament');tick();a.match(get('sector').textContent,/TOURNAMENT ROUND 1/);a.match(get('countdown').innerHTML,/ONE HULL/);
 const writes=saved.length;click('return');a.equal(saved.length,writes);
});
