import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

export function harness({fetch=async()=>new Response('{}'),now=1_800_000_000_000}={}){
  const local=new Map(),session=new Map(),window=new EventTarget(),document=new EventTarget(),timers=new Map();let nextTimer=0;
  document.visibilityState='visible';
  const storage=map=>({getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)});
  const context={fetch:(...args)=>fetch(...args),localStorage:storage(local),sessionStorage:storage(session),window,document,Event,atob:value=>Buffer.from(value,'base64').toString('binary'),Date:class extends Date{static now(){return now}},setTimeout:(fn,delay)=>{const id=++nextTimer;timers.set(id,{fn,delay});return id},clearTimeout:id=>timers.delete(id),FormData,URL,URLSearchParams,Headers,Response};
  function load(file,env={DEV:false}){
    const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');const exports={};
    const output=ts.transpileModule(source.replaceAll('import.meta.env','__vite_env__'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
    vm.runInNewContext(output,{...context,exports,__vite_env__:env,require:name=>{if(name==='./session')return subject;throw new Error('Unexpected module '+name)}});
    return exports;
  }
  const subject=load('lib/session.ts');
  return {subject,load,local,session,window,document,timers,advance:ms=>{now+=ms},setFetch:value=>{fetch=value},jwt:(seconds=60,sub='synthetic')=>'header.'+Buffer.from(JSON.stringify({exp:Math.floor(now/1000)+seconds,sub})).toString('base64url')+'.signature'};
}
