// SPDX-License-Identifier: AGPL-3.0-or-later
'use strict';
const assert=require('node:assert/strict');
const create=require('../web/ui/study-storage.js');
(async()=>{
 const items=new Map(),storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
 let chain=Promise.resolve();
 const locks={request:(name,fn)=>{const run=chain.then(fn);chain=run.catch(()=>{});return run}};
 const events=[];
 const a=create({storage,key:'test',locks}),b=create({storage,key:'test',locks,onStatus:x=>events.push(x)});
 assert.equal(a.load(),null);assert.equal(b.load(),null);
 const [first,second]=await Promise.all([a.save('{"scores":{"one":1}}'),b.save('{"scores":{}}')]);
 assert.equal(first,true);assert.equal(second,false);
 assert.equal(storage.getItem('test'),'{"scores":{"one":1}}');
 assert.equal(b.status(),'conflict');assert.deepEqual(events,['conflict']);
 assert.equal(await b.save('{"scores":{"two":2}}'),false);
 const c=create({storage,key:'test'});assert.equal(c.load(),'{"scores":{"one":1}}');
 assert.equal(await a.save('{"scores":{"one":2}}'),true);
 assert.equal(c.check(),false);assert.equal(c.status(),'conflict');
 const d=create({storage,key:'test'});d.load();assert.equal(await d.save('{"scores":{"one":3}}'),true);
 assert.equal(storage.getItem('test'),'{"scores":{"one":3}}');
 storage.setItem('test','new data');assert.equal(await d.save('stale'),false);
 const failure=create({storage:{getItem(){throw Error('blocked')}},key:'x'});assert.equal(failure.load(),null);assert.equal(failure.status(),'failed');
 console.log('PASS stale and concurrent tab writes protected; reload, fallback and blocked storage');
})().catch(e=>{console.error(e);process.exitCode=1});
