// Session lifecycle checks use only the isolated profile created by acceptance-ui.cjs.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');

module.exports=async function sessionUi(ctx){
  const {api,token,workspace,base,navigate,click,expression,evaluate,until,command,checks,profile}=ctx;
  const secret=fs.readFileSync(path.join(profile,'data/secret.key'),'utf8').trim();
  const original=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());
  function shortToken(seconds){
    const header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
    const payload=Buffer.from(JSON.stringify({...original,exp:Math.floor(Date.now()/1000)+seconds})).toString('base64url');
    const data=header+'.'+payload;
    return data+'.'+crypto.createHmac('sha256',secret).update(data).digest('base64url');
  }
  async function restore(value=token){
    await expression((value,ws)=>{localStorage.setItem('dl_token',value);localStorage.setItem('dl_workspace',ws);sessionStorage.removeItem('taxfold_session_notice')},value,workspace);
    await navigate(base,'/about');
  }
  async function signedOut(label){
    await until(()=>evaluate('location.pathname==="/login"&&document.body.innerText.includes("登录已过期")'),label,15000);
    assert.ok(await evaluate('!localStorage.getItem("dl_token")&&!localStorage.getItem("dl_workspace")'));
  }
  const before=await api('/workspaces/'+workspace+'/accounting/vouchers',undefined,token);
  await restore(shortToken(5));
  await signedOut('idle token expires automatically without clicking');
  checks.push('idle session expires and returns to sign-in with an explanation, without a request');

  await restore();
  // Keep the current UI mounted, change only the synthetic token sent to the API.
  // Its expiry remains in the future but the server rejects the invalid signature.
  const invalid=token.slice(0,token.lastIndexOf('.')+1)+'invalid-synthetic-signature';
  await expression(value=>localStorage.setItem('dl_token',value),invalid);
  await click('检查更新');await signedOut('update-check 401 redirects to sign-in');
  checks.push('checking updates with a server-rejected session signs out instead of silently doing nothing');

  await expression(()=>{for(const [selector,value] of [['input[type=email]','desktop-ui@example.com'],['input[type=password]','SyntheticDesktopOnly123!']]){const input=document.querySelector(selector);Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}});
  await click('登录');await until(()=>evaluate('location.pathname==="/dashboard"&&Boolean(document.querySelector("main h1"))'),'real sign-in after expiry');
  assert.ok(await evaluate('!sessionStorage.getItem("taxfold_session_notice")'));
  checks.push('real email/password sign-in works after expiry and clears the expiry notice');

  await restore();
  await command('Network.enable');
  await command('Network.setBlockedURLs',{urls:['*api/v1/update/check*']});
  await click('检查更新');
  await until(()=>evaluate('Boolean(document.querySelector("[role=alert]"))'),'network failure shown');
  assert.equal(await evaluate('location.pathname'),'/about');
  assert.ok(await evaluate('Boolean(localStorage.getItem("dl_token"))'));
  await command('Network.setBlockedURLs',{urls:[]});
  checks.push('update-check network failure shows a visible error and keeps a valid login');

  await restore();
  const after=await api('/workspaces/'+workspace+'/accounting/vouchers',undefined,token);
  assert.equal(after.total,before.total);assert.deepEqual(after.items,before.items);
  checks.push('sign-in restoration works after expiry and saved vouchers remain unchanged');
};
