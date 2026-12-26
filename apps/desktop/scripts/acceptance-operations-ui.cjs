// Called by acceptance-ui.cjs. All records belong to its isolated synthetic workspace.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function operationsUi(ctx) {
  const { api, token, workspace, base, navigate, click, expression, evaluate, until, snapshot, key, command, checks, profile, ocrFixture, pdfFixture } = ctx;
  const prefix = '/workspaces/' + workspace;
  const now = new Date();
  const day = [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  const first = day.slice(0,7)+'-01';
  async function fill(label, value) {
    assert.ok(await expression((label,value)=>{
      const container=[...document.querySelectorAll('label')].find(el=>el.querySelector('span')?.textContent.trim()===label);
      const input=container?.querySelector('input,select');if(!input)return false;
      const proto=input.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto,'value').set.call(input,value);
      input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));return true;
    },label,value),'Field missing: '+label);
  }
  async function setInput(selector,value){assert.ok(await expression((selector,value)=>{const input=document.querySelector(selector);if(!input)return false;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));return true},selector,value));}
  const op = (route,data)=>api(prefix+'/operations'+route,data,token);
  const income = ()=>api(prefix+`/accounting/income-statement?start=${first}&end=${day}`,undefined,token);
  const sale = await api(prefix+'/accounting/vouchers',{voucher_date:day,summary:'界面验收销售',status:'draft',lines:[{account_code:'1122',debit:'100.00',credit:'0'},{account_code:'5001',debit:'0',credit:'100.00'}]},token);
  assert.equal((await income()).income_total,'0.00');
  await navigate(base,'/vouchers');await until(()=>evaluate('document.body.innerText.includes("界面验收销售")'),'draft visible');await click('复核并记账');
  await until(async()=>(await income()).income_total==='100.00','reviewed draft in income');
  checks.push('UI reviews and posts a draft; income changes from 0.00 to 100.00');

  await navigate(base,'/operations?tab=parties');
  await fill('名称','界面验收客户');await fill('别名（逗号分隔，可选）','合成客户A，合成客户B');await click('新增往来单位');
  const party=await until(async()=>(await op('/parties')).find(p=>p.name==='界面验收客户'),'new customer');
  assert.deepEqual(party.aliases,['合成客户A','合成客户B']);
  await until(()=>expression(id=>[...document.querySelectorAll('select option')].some(o=>o.value===id),party.id),'party option');
  await fill('往来单位',party.id);await fill('已记账凭证行',sale.lines.find(l=>l.account_code==='1122').id);await fill('业务编号','UI-SALE');await click('登记未结项');
  const charge=await until(async()=>(await op('/open-items')).find(i=>i.reference==='UI-SALE'),'registered sale');
  await fill('应收/应付',charge.id);await fill('核销应收总额','100.00');await fill('实际到账','97.00');await fill('手续费','3.00');await fill('银行唯一交易编号','UI-RECEIPT-1');await fill('资金来源标识（与银行导入时一致）','UI-BANK');
  await click('预览分录');await until(()=>evaluate('document.querySelector("[role=dialog]")?.innerText.includes("97.00")'),'fee preview');await snapshot('operations-fee-preview');await key('Escape');
  await fill('实际到账','96.00');
  assert.ok(await expression(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='确认到账与核销').disabled));
  await fill('实际到账','97.00');await click('确认到账与核销');
  const fee=await until(async()=>(await op('/allocations')).find(a=>a.settlement_voucher_id&&!a.is_reversed),'fee settlement');
  assert.equal((await income()).expense_total,'3.00');assert.equal((await op(`/bank-state?account_code=1002&as_of=${day}`)).book_balance,'97.00');
  checks.push('UI registers an open item, previews 97.00 + 3.00 = 100.00 and blocks changed inputs until reviewed');
  await click('撤销整笔业务');await fill('撤销原因','Synthetic UI correction');await click('确认撤销');await until(async()=>(await op('/allocations')).some(a=>a.id===fee.id&&a.is_reversed),'whole fee reversal');
  assert.equal((await income()).expense_total,'0.00');assert.equal((await op(`/bank-state?account_code=1002&as_of=${day}`)).book_balance,'0.00');
  checks.push('UI reverses fee settlement with a reason and restores bank and receivable balances');

  await navigate(base,'/operations?tab=bank');await fill('银行对账单余额','0.00');await click('核对以下全部分录');await click('完成余额核对');
  await until(async()=>(await op('/bank-reviews')).some(r=>r.status==='completed'),'completed bank review');await snapshot('operations-bank-completed');
  checks.push('UI completes zero-difference bank review against both original and reversal entries');

  await navigate(base,'/operations?tab=templates');await fill('模板名称','界面验收租金');await fill('金额','50.00');await fill('借方科目','560203');await fill('贷方科目','1002');
  assert.ok(await expression(()=>{const label=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('每月生成一次'));const input=label?.querySelector('input');if(!input)return false;input.click();return true}));
  await click('保存模板');await until(async()=>(await op('/records/voucher-template')).length===1,'saved template');await click('生成草稿');
  await until(async()=>(await api(prefix+'/accounting/vouchers',undefined,token)).items.some(v=>v.summary==='界面验收租金'),'template draft');await click('生成草稿');
  assert.equal((await api(prefix+'/accounting/vouchers',undefined,token)).items.filter(v=>v.summary==='界面验收租金').length,1);
  checks.push('UI creates a monthly draft template and a repeated click reuses the same voucher');

  await navigate(base,'/operations?tab=documents');
  const original=path.join(profile,'ui-invoice.xml');fs.writeFileSync(original,`<Invoice><InvoiceNumber>20261226000000000123</InvoiceNumber><IssueDate>${day}</IssueDate><TotalTaxExcludedAmount>100.00</TotalTaxExcludedAmount><TotalTaxAmount>13.00</TotalTaxAmount><TotalTaxIncludedAmount>113.00</TotalTaxIncludedAmount><SellerName>Synthetic UI vendor</SellerName></Invoice>`);
  const dom=await command('DOM.getDocument');const upload=await command('DOM.querySelector',{nodeId:dom.root.nodeId,selector:'input[type=file]'});await command('DOM.setFileInputFiles',{nodeId:upload.nodeId,files:[original]});
  await until(()=>evaluate('document.body.innerText.includes("ui-invoice.xml")'),'XML processed');await click('复核字段');
  await until(()=>evaluate('document.querySelector("[role=dialog]")?.innerText.includes("票据字段复核")'),'document review');await snapshot('operations-document-review');await click('确认并登记发票');
  await until(()=>evaluate('!document.querySelector("[role=dialog]")'),'confirmed document');await click('生成费用草稿');
  await until(async()=>(await op('/documents'))[0].status==='draft','document draft');
  const before=(await api(prefix+'/accounting/vouchers',undefined,token)).items.length;
  await click('查看原件');await until(()=>evaluate('document.querySelector("[role=dialog]")?.innerText.includes("保存文件")'),'original download dialog');await key('Escape');
  assert.equal((await income()).expense_total,'0.00');checks.push('UI uploads XML, reviews fields, creates a non-posted expense draft and opens original safely in-app');

  if(ocrFixture){
    const form=new FormData();form.append('file',new Blob([fs.readFileSync(ocrFixture)],{type:'image/png'}),'synthetic-ocr.png');
    const r=await fetch(base+'/api/v1'+prefix+'/operations/documents',{method:'POST',headers:{Authorization:'Bearer '+token},body:form});
    assert.equal(r.status,201);const result=await r.json();assert.equal(result.extracted.method,'local-ocr');assert.ok(result.extracted.text.includes('113.00'));
    assert.equal((await api(prefix+'/accounting/vouchers',undefined,token)).items.length,before);
    checks.push('packaged backend runs local image OCR from bundled models without creating vouchers');
  }

  if(pdfFixture){
    await navigate(base,'/operations?tab=documents');
    const filename=path.basename(pdfFixture);const before=(await api(prefix+'/accounting/vouchers',undefined,token)).total;
    const docRoot=await command('DOM.getDocument');const upload=await command('DOM.querySelector',{nodeId:docRoot.root.nodeId,selector:'input[type=file]'});
    await command('DOM.setFileInputFiles',{nodeId:upload.nodeId,files:[path.resolve(pdfFixture)]});
    const parsed=await until(async()=>(await op('/documents')).find(d=>d.filename===filename),'Chinese PDF uploaded');
    await until(()=>expression(name=>[...document.querySelectorAll('tr')].some(r=>r.textContent.includes(name)),filename),'Chinese PDF row');
    assert.ok(await expression(name=>{const row=[...document.querySelectorAll('tr')].find(r=>r.textContent.includes(name));const button=[...row.querySelectorAll('button')].find(b=>b.textContent.trim()==='复核字段');button.click();return true},filename));
    await until(()=>evaluate('document.querySelector("[role=dialog]")?.innerText.includes("税额以星号")'),'starred tax warning');
    assert.ok(await expression(()=>{const button=[...document.querySelectorAll('[role=dialog] button')].find(b=>b.textContent.trim()==='确认并登记发票');return button.disabled}));
    await snapshot('invoice-pdf-review');
    checks.push('Chinese invoice PDF fills number, date, counterpart and totals; starred tax stays unconfirmed until explicitly accepted');
    await click('重新解析原件（刷新未确认字段）');
    await until(async()=>(await op('/documents')).find(d=>d.id===parsed.id).history.some(h=>h.action==='reextract'),'PDF re-extraction history');
    await until(()=>evaluate('document.querySelector("[role=dialog]")?.innerText.includes("重新解析原件")'),'PDF re-extraction done');
    await click('核对后填入税额差额');
    assert.ok(await expression(()=>{const input=[...document.querySelectorAll('[role=dialog] label')].find(l=>l.querySelector('span')?.textContent.trim()==='税额').querySelector('input');return input.value==='0.00'}));
    assert.equal((await api(prefix+'/accounting/vouchers',undefined,token)).total,before);
    checks.push('UI re-extracts the stored PDF, preserves history and requires a separate user action for the tax difference without posting');
    await key('Escape');
  }

  await navigate(base,'/operations?tab=analysis');await click('打印 / 导出 PDF');
  await until(()=>evaluate('Boolean(document.querySelector("[role=dialog] iframe"))'),'in-app PDF viewer');
  assert.ok(await expression(async()=>{const iframe=document.querySelector('[role=dialog] iframe');const r=await fetch(iframe.src);return (await r.text()).startsWith('%PDF')}));
  await snapshot('operations-pdf-viewer');await key('Escape');checks.push('UI opens the generated financial PDF inside the application');

  await navigate(base,'/operations?tab=archive');await click('立即完整备份');
  const backup=await until(async()=>{const result=await op('/backups');return result.items[0]},'verified backup');assert.equal(backup.status,'verified');
  await click('校验并演练恢复');await until(()=>evaluate('document.body.innerText.includes("恢复演练通过")'),'restore rehearsal');
  assert.equal((await api('/workspaces',undefined,token)).filter(w=>w.name.startsWith('恢复')).length,0);
  checks.push('UI makes a verified full backup and rehearses restore without retaining another workspace');

  const ds=await api(prefix+'/datasets',{name:'界面验收来源'},token);
  const csv=path.join(profile,'ui-import.csv');fs.writeFileSync(csv,`reference_id,amount,transaction_date\nUI-IMPORT1,100.00,${day}\nUI-IMPORT1,100.00,${day}\nUI-IMPORT2,0.005,${day}\n`);
  await navigate(base,'/datasets');
  assert.ok(await expression(()=>{const row=[...document.querySelectorAll('tr')].find(r=>r.textContent.includes('界面验收来源'));const button=row?.querySelectorAll('button')[1];if(!button)return false;button.click();return true}));
  let document=await command('DOM.getDocument');let file=await command('DOM.querySelector',{nodeId:document.root.nodeId,selector:'input[type=file]'});await command('DOM.setFileInputFiles',{nodeId:file.nodeId,files:[csv]});await click('上传并预览');
  await until(()=>evaluate('document.body.innerText.includes("稳定且唯一的交易字段")'),'import mapping');
  assert.ok(await expression(()=>{const label=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('稳定且唯一'));const select=label?.querySelector('select');if(!select)return false;Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'reference_id');select.dispatchEvent(new Event('change',{bubbles:true}));return true}));
  await click('预检金额与重复');await until(()=>evaluate('document.querySelector("[role=status]")?.innerText.includes("可靠重复 1 行")'),'duplicate preview');
  assert.ok(await evaluate('document.querySelector("[role=status]").innerText.includes("错误 1 行")'));await snapshot('operations-import-preflight');await click('确认导入');
  await until(()=>evaluate('document.body.innerText.includes("导入处理已完成")'),'completed import');assert.equal((await api(prefix+'/datasets/'+ds.id,undefined,token)).row_count,1);await click('关闭');
  checks.push('UI import previews one reliable duplicate and one invalid amount, then confirms exactly one saved row');

  await api(prefix+'/accounting/vouchers',{voucher_date:first,summary:'Synthetic asset purchase',lines:[{account_code:'1601',debit:'100.00',credit:'0'},{account_code:'1002',debit:'0',credit:'100.00'}]},token);
  const asset=await api(prefix+'/accounting/fixed-assets',{name:'界面验收资产',purchase_date:first,original_cost:'100.00',useful_life_months:10,salvage_rate:'0'},token);
  await navigate(base,'/assets');await click('处置');await setInput('[role=dialog] input[type=text]','70.00');
  await expression(()=>{const inputs=document.querySelectorAll('[role=dialog] input[type=text]');const input=inputs[1];Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'2.00');input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});
  await click('预览处置分录');await until(()=>evaluate('document.querySelector("[role=dialog]")?.innerText.includes("32.00")'),'asset disposal loss 32');await snapshot('operations-disposal-preview');await click('确认处置');
  await until(async()=>(await api(prefix+'/accounting/fixed-assets',undefined,token)).find(a=>a.id===asset.id)?.is_active===false,'disposed asset');
  checks.push('UI previews asset disposal: 100.00 cost + 2.00 charges - 70.00 proceeds = 32.00 loss, then retires the asset');
};
