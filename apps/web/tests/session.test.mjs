import assert from 'node:assert/strict';
import {test} from 'node:test';
import {harness} from './session-harness.mjs';

test('expired session stops a write before network access and emits a single logout event',async()=>{
  let calls=0,events=0;const h=harness({fetch:async()=>{calls++;return new Response('{}')}});const token=h.jwt(-1);h.subject.setToken(token);h.local.set('dl_workspace','synthetic');h.local.set('remembered_email','keep@example.test');h.window.addEventListener(h.subject.SESSION_EXPIRED_EVENT,()=>events++);
  await assert.rejects(h.subject.sessionFetch('/write',{method:'POST'}),{code:'SESSION_EXPIRED'});
  await assert.rejects(h.subject.sessionFetch('/again'),{code:'SESSION_EXPIRED'});
  assert.equal(calls,0);assert.equal(events,1);assert.equal(h.local.get('dl_token'),undefined);assert.equal(h.local.get('dl_workspace'),undefined);assert.equal(h.local.get('remembered_email'),'keep@example.test');assert.equal(h.session.get(h.subject.SESSION_NOTICE_KEY),'expired');
});

test('server 401 expires a matching active session; 403 and network failures preserve it',async()=>{
  const h=harness();const token=h.jwt();h.subject.setToken(token);
  h.setFetch(async()=>new Response('{}',{status:403}));assert.equal((await h.subject.sessionFetch('/forbidden')).status,403);assert.equal(h.subject.getToken(),token);
  h.setFetch(async()=>{throw new TypeError('Failed to fetch')});await assert.rejects(h.subject.sessionFetch('/offline'),/Failed to fetch/);assert.equal(h.subject.getToken(),token);
  h.setFetch(async()=>new Response('{}',{status:401}));await assert.rejects(h.subject.sessionFetch('/expired'),{code:'SESSION_EXPIRED'});assert.equal(h.subject.getToken(),null);
});

test('late 401 and success responses from a previous session cannot affect a new login',async()=>{
  for(const status of [200,401]){
    let finish;const h=harness({fetch:()=>new Promise(resolve=>{finish=resolve})});h.subject.setToken(h.jwt(60,'old'));const pending=h.subject.sessionFetch('/old');const newer=h.jwt(120,'new');h.subject.setToken(newer);finish(new Response('{}',{status}));await assert.rejects(pending,{code:'SESSION_EXPIRED'});assert.equal(h.subject.getToken(),newer);assert.equal(h.session.get(h.subject.SESSION_NOTICE_KEY),undefined);
  }
});

test('idle expiry signs out without a request; focus and resume recheck the wall clock',()=>{
  for(const trigger of ['timer','focus','visibilitychange']){
    const h=harness();const token=h.jwt(2);h.subject.setToken(token);const off=h.subject.watchSession(token);assert.equal([...h.timers.values()][0].delay,2000);h.advance(2001);
    if(trigger==='timer')[...h.timers.values()][0].fn();else (trigger==='focus'?h.window:h.document).dispatchEvent(new Event(trigger));
    assert.equal(h.subject.getToken(),null);off();assert.equal(h.timers.size,0);
  }
});

test('malformed or missing expiry is treated as invalid and a fresh login clears the expiry notice',()=>{
  for(const token of ['bad','x.'+Buffer.from('{}').toString('base64url')+'.y']){
    const h=harness();h.subject.setToken(token);const off=h.subject.watchSession(token);assert.equal(h.subject.getToken(),null);h.subject.setToken(h.jwt());assert.equal(h.session.get(h.subject.SESSION_NOTICE_KEY),undefined);off();
  }
});

test('watcher teardown and external token changes stop the old expiry timer',()=>{
  const h=harness();const old=h.jwt(1);h.subject.setToken(old);let changed=0;const off=h.subject.watchSession(old,()=>changed++);h.subject.setToken(h.jwt(20,'new'));h.window.dispatchEvent(new Event('focus'));assert.equal(changed,1);assert.equal(h.timers.size,0);off();
});

test('wrong login credentials stay an API error without an expiry notice',async()=>{
  const h=harness({fetch:async()=>new Response(JSON.stringify({error:'Invalid credentials'}),{status:401})});const api=h.load('lib/api.ts');await assert.rejects(api.auth.login('a@example.test','incorrect'),/Invalid credentials/);assert.equal(h.session.get(h.subject.SESSION_NOTICE_KEY),undefined);
});

const requests=[
  ['update check',api=>api.update.check(true,true)],
  ['dataset upload',api=>api.datasets.upload('ws','ds',new Blob(['x']),'auto')],
  ['reconciliation export',api=>api.reconciliation.export('ws','job')],
  ['voucher import',api=>api.accounting.importVouchers('ws',new Blob(['x'] ))],
  ['tax calculation export',api=>api.accounting.exportCalculation('ws','calc')],
  ['financial export',api=>api.maintenance.financials('ws','xlsx')],
  ['backup download',api=>api.maintenance.backup('ws')],
  ['backup restore',api=>api.maintenance.restore('ws',new Blob(['x'] ))],
  ['template upload',api=>api.exportTemplates.upload('ws','test',new Blob(['x'] ))],
];
for(const [name,run] of requests)test(`${name} uses the common 401 session handler`,async()=>{
  const h=harness({fetch:async()=>new Response('{}',{status:401})});h.subject.setToken(h.jwt());await assert.rejects(run(h.load('lib/api.ts')),{code:'SESSION_EXPIRED'});assert.equal(h.subject.getToken(),null);
});
for(const [name,run] of [['operations JSON',ops=>ops.operation('ws','/parties')],['original/PDF download',ops=>ops.operationFile('ws','/documents/doc/original')]])test(`${name} uses the common 401 session handler`,async()=>{
  const h=harness({fetch:async()=>new Response('{}',{status:401})});h.subject.setToken(h.jwt());await assert.rejects(run(h.load('lib/operations.ts')),{code:'SESSION_EXPIRED'});assert.equal(h.subject.getToken(),null);
});
