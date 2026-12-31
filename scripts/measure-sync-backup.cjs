/* SPDX-License-Identifier: AGPL-3.0-or-later. Offline, synthetic-only backup envelope measurement. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {performance} = require('node:perf_hooks');
const {seal, open} = require('../shared/static/coach-core.js');
const groups = require('../shared/content/official-questions.json');
const vocabulary = require('../shared/static/data/words.json');
const LIMIT = 5 * 1024 * 1024;
const LEGACY_LIMIT = 768 * 1024;
const CHUNK = 256 * 1024;
const password = 'Synthetic local measurement, not a credential';
const now = Date.UTC(2026, 11, 25, 12);
const official = groups.flatMap(g => g.statements.map(q => String(q.number)));
// Match the assembly script's stable Community exercise identifiers.
const community = fs.readFileSync(path.join(__dirname, '../shared/content/concepts.psv'), 'utf8')
    .split(/\r?\n/).filter(line => /^\d+\|/.test(line))
    .flatMap(line => {const topic = Number(line.split('|', 1)[0]); return [String(80000 + topic * 2), String(80001 + topic * 2)];});
const ids = [...new Set([...official, ...community])];
const wordCount = new Set([...(vocabulary.common ?? []), ...Object.values(vocabulary.topics ?? {}).flatMap(t => t.vocabulary ?? [])]
    .map(w => w.term.toLowerCase())).size;
assert(ids.length >= 2500 && official.length >= 30 && wordCount > 0);
const mem = [1.23456789012345, 2.34567890123456, 6.7890123456789, now, now + 86400000, 2, 20, 3];
const score = () => ({seen:20,correct:17,run:2,due:now + 86400000,last:now,solo:18,won:16,lastGuess:false,
    weak:true,gap:false,assisted:false,mem:[...mem],soloRun:2,cause:'rule',helpCount:2,guessCount:3,seconds:217,timed:12});
function state(scoreCount, heavy = false) {
    const s = {version:1,goal:20,size:30,mode:0,rate:.9,dark:false,original:false,studio:false,mix:'topics',round:null,exam:null,
        days:{'2026-12-24':30,'2026-12-25':50},history:[],scores:{},stars:{},deck:{},lex:{},skills:{},course:null,drive:{},read:{},scenes:{},lang:0};
    for (const id of ids.slice(0, scoreCount)) s.scores[id] = score();
    if (heavy) {
        for (let i=0; i<wordCount; i++) {
            s.deck[i] = {run:12,due:now+86400000};
            s.lex[i] = {run:12,due:now+86400000,mem:[...mem],tries:20,hits:17,task:'meaning'};
        }
        for (let i=0; i<40; i++) {
            const sheet = official.slice(i*30, (i+1)*30), start = now-(i+1)*3600000;
            s.history.push({ids:sheet,i:29,answers:Object.fromEntries(sheet.map((id,k)=>[id,k%2===0])),flags:{},start,
                end:start+1200000,finished:start+900000,novel:30});
        }
    }
    return s;
}
const digest = data => createHash('sha256').update(data).digest('hex');
async function measure(label, payload) {
    const clearBytes = Buffer.byteLength(JSON.stringify(payload));
    let t = performance.now();
    const raw = await seal(payload, password);
    const sealMs = Math.round(performance.now()-t), serialized = Buffer.from(raw, 'utf8');
    // Illustrate byte framing only; actual protocol server/client tests are separate.
    const chunks = [];
    for (let p = 0; p < serialized.length; p += CHUNK) chunks.push(serialized.subarray(p,p+CHUNK));
    const reconstructed = Buffer.concat(chunks);
    assert.equal(digest(reconstructed), digest(serialized));
    assert(chunks.every(part => part.byteLength <= CHUNK));
    t = performance.now();
    const clear = await open(JSON.parse(reconstructed.toString('utf8')), password);
    const openMs = Math.round(performance.now()-t);
    assert.deepEqual(clear, payload);
    return {case:label, score_records:Object.keys(payload.scores ?? {}).length,
        vocabulary_records:Object.keys(payload.deck ?? {}).length, mock_records:payload.history?.length ?? 0,
        plaintext_bytes:clearBytes, serialized_envelope_bytes:serialized.length, chunks:chunks.length,
        legacy_v1_fits:serialized.length <= LEGACY_LIMIT, chunked_v2_fits:serialized.length <= LIMIT,
        roundtrip:'passed', local_seal_wall_ms:sealMs,local_open_wall_ms:openMs};
}
(async()=>{
    const results=[];
    for(const n of [100, 500, 1000, 2500, ids.length]) results.push(await measure(`${n} score records`,state(n)));
    results.push(await measure('heavy synthetic study', state(ids.length, true)));
    // Find a byte-exact near-boundary padding length using the actual envelope's known overhead.
    // This is a transport-only synthetic value, NOT an app-restore-compatible study payload.
    const stub = {syntheticOnlyPadding:''};
    const baseline = await seal(stub,password);
    const clear = Buffer.byteLength(JSON.stringify(stub));
    const overhead = Buffer.byteLength(baseline) - 4*Math.ceil((clear+16)/3); // AES-GCM 128-bit auth tag
    const bytesFor = n => overhead + 4*Math.ceil((clear+n+16)/3);
    let n = 3*Math.floor((LIMIT-overhead)/4)-clear-16;
    assert(n>=0 && bytesFor(n)<=LIMIT && bytesFor(n+1)>LIMIT);
    const near=await measure('transport only: largest envelope fitting 5 MiB',{syntheticOnlyPadding:'x'.repeat(n)});
    const over=await measure('transport only: smallest envelope exceeding 5 MiB',{syntheticOnlyPadding:'x'.repeat(n+1)});
    assert(near.chunked_v2_fits && near.chunks===20 && LIMIT-near.serialized_envelope_bytes<4);
    assert(!over.chunked_v2_fits && over.chunks===21 && over.serialized_envelope_bytes-LIMIT<=4);
    results.push(near,over);
    console.log(JSON.stringify({runtime:process.version, scope:'No network; actual v1 AES-GCM/PBKDF2 serializer and local decrypt roundtrip. Wall times are NOT Worker CPU. Transport-padding samples are not valid app restore records or server tests.',node_compatible_max_bytes:LIMIT,legacy_max_bytes:LEGACY_LIMIT,chunk_bytes:CHUNK,measurements:results},null,2));
})().catch(err=>{console.error(err.message);process.exitCode=1;});
