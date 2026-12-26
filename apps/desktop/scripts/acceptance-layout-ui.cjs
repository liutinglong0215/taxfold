const assert=require('node:assert/strict');

module.exports=async function layoutUi(ctx){
  const {api,token,base,navigate,expression,command,snapshot,checks}=ctx;
  const now=new Date(),day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),'15'].join('-');
  const cases=[
    {name:'loss-only',income:'0.00',expense:'198.00'},
    {name:'positive',income:'500.00',expense:'100.00'},
    {name:'negative-income',income:'-500.00',expense:'100.00'},
    {name:'zero',income:'0.00',expense:'0.00'},
    {name:'one-cent',income:'0.01',expense:'0.02'},
    {name:'mixed-months',income:'1200.00',expense:'1400.00',prior:true},
    {name:'large-values',income:'99999999.99',expense:'99999999.98'},
  ];
  for(const scenario of cases){
    const ws=await api('/workspaces',{name:'Synthetic chart '+scenario.name},token);
    const prefix='/workspaces/'+ws.id+'/accounting/vouchers';
    const lines=[];
    const income=Number(scenario.income),expense=Number(scenario.expense);
    if(income>0)lines.push({account_code:'1002',debit:scenario.income,credit:'0'},{account_code:'5001',debit:'0',credit:scenario.income});
    if(income<0)lines.push({account_code:'5001',debit:String(-income),credit:'0'},{account_code:'1002',debit:'0',credit:String(-income)});
    if(expense>0)lines.push({account_code:'5602',debit:scenario.expense,credit:'0'},{account_code:'1002',debit:'0',credit:scenario.expense});
    if(!lines.length)lines.push({account_code:'1001',debit:'1.00',credit:'0'},{account_code:'1002',debit:'0',credit:'1.00'});
    await api(prefix,{voucher_date:day,summary:'Synthetic chart '+scenario.name,lines},token);
    if(scenario.prior){
      const previous=new Date(now.getFullYear(),now.getMonth()-1,15);
      const date=[previous.getFullYear(),String(previous.getMonth()+1).padStart(2,'0'),'15'].join('-');
      await api(prefix,{voucher_date:date,summary:'Synthetic prior profit',lines:[{account_code:'1002',debit:'250.00',credit:'0'},{account_code:'5001',debit:'0',credit:'250.00'}]},token);
    }
    await expression(id=>localStorage.setItem('dl_workspace',id),ws.id);
    for(const [width,height] of [[800,768],[1280,800],[1920,1080]]){
      await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      await navigate(base,'/dashboard');
      const state=await expression(()=>{
        const card=document.querySelector('[data-dashboard-trend]'),plot=document.querySelector('[data-trend-plot]');
        if(!plot)throw new Error('Trend plot missing');
        const rect=plot.getBoundingClientRect(),labels=document.querySelector('[data-trend-labels]').getBoundingClientRect(),zero=document.querySelector('[data-trend-zero]').getBoundingClientRect();
        const bars=[...plot.querySelectorAll('[data-trend-value]')].map(el=>{const r=el.getBoundingClientRect();return {value:Number(el.dataset.trendValue),month:el.parentElement.dataset.trendMonth,top:r.top,bottom:r.bottom,left:r.left,right:r.right}});
        const main=document.querySelector('main');
        return {bars,plot:{top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right},zero:zero.top,labels:labels.top,cardBottom:card.getBoundingClientRect().bottom,balances:document.querySelector('[data-dashboard-balances]').getBoundingClientRect().top,mainWidth:main.clientWidth,mainScroll:main.scrollWidth};
      });
      assert.ok(state.mainScroll<=state.mainWidth+1,scenario.name+' main overflow');
      assert.ok(state.labels>=state.plot.bottom-1,'month labels overlap plot');
      assert.ok(state.balances>=state.cardBottom,'balances overlap chart');
      assert.equal(state.bars.length,12);
      const currentBars=state.bars.filter(bar=>bar.month===day.slice(0,7));
      assert.deepEqual(currentBars.map(bar=>Math.round(bar.value*100)),[Math.round(income*100),Math.round((income-expense)*100)],'chart values must match independent fixture totals');
      const high=Math.max(0,...state.bars.map(bar=>bar.value)),low=Math.min(0,...state.bars.map(bar=>bar.value));
      for(const bar of state.bars){
        assert.ok(bar.top>=state.plot.top-1&&bar.bottom<=state.plot.bottom+1&&bar.left>=state.plot.left-1&&bar.right<=state.plot.right+1,'bar leaves plot');
        assert.ok(Math.abs((bar.value<0?bar.top:bar.bottom)-state.zero)<=2,'bar does not meet shared zero axis');
        const expectedHeight=Math.abs(bar.value)/(high-low||1)*(state.plot.bottom-state.plot.top-24);
        assert.ok(Math.abs((bar.bottom-bar.top)-expectedHeight)<=1,'bars must use a common proportional scale');
      }
      if(scenario.prior)assert.ok(state.bars.some(bar=>bar.value>0)&&state.bars.some(bar=>bar.value<0),'mixed periods contain gains and losses');
      if(width===1920)await snapshot('trend-'+scenario.name);
    }
    checks.push('trend '+scenario.name+' keeps bars, zero axis and labels inside their regions at 800, 1280 and 1920px');
  }
};
