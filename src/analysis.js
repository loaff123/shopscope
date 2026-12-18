/* Browser and Node share this model. All monetary amounts remain in integer
   cents until the presentation layer. Dates are business dates, not instants. */
(() => {
  'use strict';
  const {parse} = typeof module === 'object' ? require('./csv.js') : globalThis.ShopCSV;
  const ms = 86400000;
  const iso = day => new Date(day * ms).toISOString().slice(0,10);
  function dayOf(s) {
    if (!/^(19|20)\d\d-\d\d-\d\d$/.test(s)) throw Error('Expected a date like 2026-10-31');
    const n = Date.parse(s + 'T00:00:00Z')/ms;
    if (!Number.isFinite(n) || iso(n) !== s) throw Error('Invalid calendar date');
    return n;
  }
  function qty(v,field) {
    if (!/^\d{1,7}$/.test(v)) throw Error(field+' must be a non-negative integer up to 9,999,999');
    return Number(v);
  }
  function cents(v,field) {
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) throw Error(field+' must be a non-negative amount with up to two decimals');
    const [whole,fraction=''] = v.split('.');
    return Number(whole)*100+Number(fraction.padEnd(2,'0'));
  }
  function read(text,label,headers,make) {
    let data;
    try { data=parse(text); } catch(e){ throw Error(label+' · '+e.message); }
    const names=data.headers.map(s=>s.toLowerCase());
    for (const h of headers) if (names.filter(x=>x===h).length!==1) throw Error(label+' · Expected one column named '+h);
    const positions=headers.map(h=>names.indexOf(h));
    return data.rows.map((r,i)=>{
      try {
        const vals=positions.map(p=>r[p].trim());
        if (vals.some(s=>!s || s.length>160)) throw Error('Fields must contain 1–160 characters');
        return make(...vals);
      } catch(e){throw Error(label+' · '+(i+2)+' · '+e.message);}
    });
  }
  function load(catalog,ledger) {
    const index=new Set();
    const products=read(catalog,'Products',['sku','product','category','on_hand','reorder_at','target'],
      (sku,name,category,stock,threshold,goal)=>{
        if(index.has(sku)) throw Error('Repeated SKU '+sku);
        index.add(sku);
        const onHand=qty(stock,'on_hand'), reorderAt=qty(threshold,'reorder_at'), target=qty(goal,'target');
        if(target<=reorderAt)throw Error('target must exceed reorder_at');
        return {sku,name,category,onHand,reorderAt,target,order:onHand<=reorderAt?target-onHand:0};
      });
    const sales=read(ledger,'Sales',['date','sku','units','returned','unit_price','unit_cost'],
      (date,sku,sold,back,price,cost)=>{
        if(!index.has(sku)) throw Error('Unknown SKU '+sku);
        const day=dayOf(date),gross=qty(sold,'units'),returns=qty(back,'returned');
        if (returns>gross) throw Error('returned exceeds units');
        const units=gross-returns;
        return {day,sku,units,returns,revenue:units*cents(price,'unit_price'),cost:units*cents(cost,'unit_cost')};
      });
    // Bound every subtotal and the sum across the file to Excel's 15 digits.
    if(['revenue','cost'].some(key=>sales.reduce((sum,s)=>sum+s[key],0)>999999999999999))
      throw Error('Totals exceed the supported monetary range');
    const dates=sales.map(s=>s.day);
    return {products,sales,start:Math.min(...dates),end:Math.max(...dates)};
  }
  const empty=()=>({revenue:0,profit:0,units:0,returns:0});
  function apply(t,r) {
    t.revenue+=r.revenue;t.profit+=r.revenue-r.cost;t.units+=r.units;t.returns+=r.returns;
  }
  function analyse(model,days=30,category='') {
    if(![7,14,30].includes(days)) throw Error('Choose 7, 14 or 30 days');
    const products=model.products.filter(p=>!category||p.category===category).map(p=>({...p,...empty()}));
    if(!products.length)throw Error('Unknown category');
    const bySku=new Map(products.map(p=>[p.sku,p]));
    const start=model.end-days+1;
    const comparable=model.start<=start-days;
    const daily=Array.from({length:days},(_,i)=>({date:iso(start+i),...empty()}));
    const previous=daily.map((_,i)=>({date:iso(start-days+i),...empty()}));
    const total=empty(),prior=empty();
    for (const r of model.sales){
      const item=bySku.get(r.sku);
      if(!item || r.day<start-days) continue;
      const n=r.day-start;
      if(n>=0) {
        apply(item,r);apply(daily[n],r);apply(total,r);
      } else if (comparable) { apply(previous[n+days],r);apply(prior,r); }
    }
    products.sort((a,b)=>b.revenue-a.revenue||a.sku.localeCompare(b.sku,'en'));
    const restock=products.filter(p=>p.order>0).sort((a,b)=>a.onHand-b.onHand||b.order-a.order);
    return {days,category,start:iso(start),end:iso(model.end),total,prior:comparable?prior:null,
      daily,previous:comparable?previous:null,products,restock,partial:model.start>start};
  }
  function report(a,zh=false){
    const names=zh?['概览','每日明细','商品','补货清单']:['Summary','Daily','Products','Restock'];
    const overview=zh?['起始日','截止日','分类','净销售额 (AUD)','毛利 (AUD)','净销量','退货件数','补货商品数']:['From','To','Category','Net sales (AUD)','Gross profit (AUD)','Net units','Returns','SKUs to restock'];
    const daily=zh?['日期','净销售额 (AUD)','毛利 (AUD)','净销量','退货件数','上期日期','上期销售额 (AUD)','上期毛利 (AUD)','上期净销量']:['Date','Net sales (AUD)','Gross profit (AUD)','Net units','Returns','Previous date','Previous sales (AUD)','Previous profit (AUD)','Previous units'];
    const labels=zh?['SKU','商品名','分类','库存','补货线','目标库存','建议补货量']:['SKU','Product','Category','On hand','Reorder at','Target','Order units'];
    const totals=r=>[r.revenue/100,r.profit/100,r.units,r.returns];
    const item=p=>[p.sku,p.name,p.category,p.onHand,p.reorderAt,p.target,p.order];
    const widths=[18,31,23,15,16,16,18];
    return [
      {name:names[0],headers:overview,widths:[16,16,23,22,22,16,16,20],rows:[[a.start,a.end,a.category||(zh?'全部':'All'),...totals(a.total),a.restock.length]]},
      {name:names[1],headers:daily,widths:[17,21,24,15,15,19,25,25,19],rows:a.daily.map((r,i)=>{
        const prev=a.previous?.[i];
        return [r.date,...totals(r),...(prev?[prev.date,...totals(prev).slice(0,3)]:['','','',''])];
      })},
      {name:names[2],headers:[...labels,...daily.slice(1,5)],widths:[...widths,22,23,16,16],rows:a.products.map(p=>[...item(p),...totals(p)])},
      {name:names[3],headers:labels,widths,rows:a.restock.map(item)}
    ];
  }
  const api={load,analyse,report};
  if(typeof module==='object')module.exports=api;
  else globalThis.ShopScope=api;
})();
