import assert from 'node:assert/strict';
import {keepScreenAwake} from '../web/wake-lock.mjs';
const settle=()=>new Promise(resolve=>setImmediate(resolve));
class Sentinel extends EventTarget{
 released=false;
 async release(){this.released=true;this.dispatchEvent(new Event('release'))}
}
const doc=new EventTarget(),win=new EventTarget();doc.visibilityState='visible';
let requests=0,locks=[],fail=false,deferred=null;
const nav={wakeLock:{async request(type){assert.equal(type,'screen');requests++;if(fail)throw Error('denied');const lock=new Sentinel();locks.push(lock);if(deferred)await deferred;return lock}}};
const controller=keepScreenAwake(doc,win,nav);
controller.start();doc.dispatchEvent(new Event('pointerdown'));await settle();
assert.equal(requests,1);
doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));await settle();assert(locks[0].released);
doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));await settle();assert.equal(requests,2);
await locks[1].release();doc.dispatchEvent(new Event('keydown'));await settle();assert.equal(requests,3);
win.dispatchEvent(new Event('pagehide'));await settle();assert(locks[2].released);
win.dispatchEvent(new Event('pageshow'));await settle();assert.equal(requests,4);
controller.stop();await settle();assert(locks[3].released);
fail=true;controller.start();await settle();assert.equal(requests,5);
fail=false;doc.dispatchEvent(new Event('touchend'));await settle();assert.equal(requests,6);
controller.stop();
let resolve;deferred=new Promise(r=>resolve=r);controller.start();controller.stop();resolve();await settle();assert(locks.at(-1).released,'late lock must not survive stop');
keepScreenAwake(doc,win,{}).start();
console.log('Wake lock: lifecycle, duplicate suppression, denial, retry, unsupported browser, late resolution OK');
