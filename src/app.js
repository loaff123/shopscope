(() => {
'use strict';
const $ = s=>document.querySelector(s);
const dialog=$('dialog');
const {load,analyse,report}=ShopScope;
const {products,sales}=sampleStore;
let model=load(products,sales),a,zh=location.hash==='#zh',isSample=true;
let days=30,category='',key='revenue',search='',sort='revenue',atRisk=false,page=0;
const t=(en,cn)=>zh?cn:en;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const integer=x=>x.toLocaleString('en-AU');
const money=n=>(n<0?'−':'')+'$'+(Math.abs(n)/100).toLocaleString('en-AU',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
const show=(value,metric=key)=>metric==='units'?integer(value):money(value);
const short=date=>new Intl.DateTimeFormat(zh?'zh-CN':'en-AU',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date));
const label=k=>({revenue:t('Net sales','净销售额'),profit:t('Gross profit','毛利'),units:t('Units sold','净销量')})[k];
const keys=['revenue','profit','units'];
const icons={
  upload:'M12 17V3m-5 5 5-5 5 5M4 16v5h16v-5',download:'M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6L12 14m0 3h.01',
  lang:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q4 12 12 22Q20 12 12 2',
  box:'m3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M8 4.5l9 5',
  right:'m9 6 6 6-6 6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',close:'M5 5l14 14M5 19 19 5',
  cart:'M2 5h20l-2 6H4zm2 6v10h16V11m-11 10v-6h6v6M7 6v5m10-5v5',
  next:'M3 12h18m-6-6 6 6-6 6',sort:'M8 4v16m-4-4 4 4 4-4m4 4V4m-4 4 4-4 4 4'
};
const icon=(n,size=17)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${icons[n]}"/></svg>`;
const btn=(action,txt,ic,cl='')=>`<button type="button" class="${cl}" data-act="${action}">${ic?icon(ic):''}${txt}</button>`;
function render(){
  a=analyse(model,days,category);
  document.documentElement.lang=zh?'zh-Hans':'en';
  document.title='ShopScope · '+t('Sales overview','销售概览');
  $('nav').innerHTML=btn('guide',t('How it works','使用说明'),'help')+btn('lang',t('中文','English'),'lang')+
    btn('import',t('Import data','导入数据'),'upload','outlined');
  const choices=Array.from(new Set(model.products.map(p=>p.category)));
  $('#top').innerHTML=`<div class="title"><h1>${t('Sales overview','销售概览')}</h1><p>${icon('cart',16)}${isSample?'Field &amp; Form <span class="pill">'+t('Sample store','虚构商店')+'</span>':t('Your data','已导入本地数据')+btn('reset',t('Restore sample','恢复示例'))} <span class="currency">AUD</span></p></div>
    <div class="controls"><select id="category" aria-label="${t('Category','品类')}"><option value="">${t('All categories','全部品类')}</option>${choices.map(c=>`<option ${category===c?'selected':''} value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
    <select id="days" aria-label="${t('Period','时间范围')}">${[7,14,30].map(n=>`<option value="${n}" ${days===n?'selected':''}>${t('Last '+n+' days','近 '+n+' 天')}</option>`).join('')}</select>
    ${btn('export',t('Export Excel','导出 Excel'),'download','primary')}</div>`;
  $('#days').onchange=e=>{days=Number(e.target.value);page=0;render();};
  $('#category').onchange=e=>{category=e.target.value;search='';page=0;render();};
  drawOverview(); drawStock(); drawProducts();
  $('footer').innerHTML=`<span>ShopScope · Siyan Zhao</span><span>${t('Your files stay on this device','文件只在本机处理')}</span><a href="https://github.com/loaff123/shopscope" target="_blank" rel="noopener">GitHub ↗</a>`;
}
function change(k){
  if(!a.prior || a.prior[k]<=0) return '<small>—</small>';
  const n=(a.total[k]/a.prior[k]-1)*100;
  return `<small class="trend ${n<0?'loss':''}">${n===0?'':n>0?'↗':'↘'} ${Math.abs(n).toFixed(1)}%</small>`;
}
function drawOverview(){
  const period=t(short(a.start)+' – '+short(a.end)+' '+a.end.slice(0,4),a.start+' 至 '+a.end);
  $('#overview').innerHTML=`<div class="metrics">${keys.map(k=>`<button data-key="${k}" aria-pressed="${k===key}"><span>${label(k)}</span><b>${show(a.total[k],k)}</b>${change(k)}</button>`).join('')}</div>
    <div class="legend"><span>${esc(period)}</span>${a.prior?'<span>'+t('Previous '+days+' days','前 '+days+' 天')+'</span>':'<small>'+t('No full comparison period','无完整对比期')+'</small>'}</div>
    <div id="chart" role="group" aria-label="${label(key)}"></div>
    <div class="note">${a.partial?t('Partial period. Dates without rows count as zero.','数据不足整期，缺失日期按零计。'):t('Returns deducted','已扣除退货')} · ${integer(a.total.returns)} ${t('units returned','件退货')}</div>`;
  drawChart();
}
function drawChart(){
  const el=$('#chart');
  const width=el.clientWidth||620,height=el.clientHeight||238;
  const series=[...a.daily,...(a.previous||[])].map(p=>p[key]);
  const max=Math.max(1,...series),min=Math.min(0,...series);
  const unit=key==='units'?1:100;
  const base=10**Math.floor(Math.log10((max-min)/unit/4));
  const step=Math.max(1,([1,2,2.5,5,10].find(n=>n*base*4*unit>=max-min)||10)*base*unit);
  const high=Math.ceil(max/step)*step,low=Math.floor(min/step)*step;
  const left=width<450?44:58, right=width-14;
  const x=i=>left+i*(right-left)/(days-1),y=n=>height-30-(n-low)*(height-45)/(high-low);
  const points=list=>list.map((r,i)=>(i?'L':'M')+x(i)+' '+y(r[key])).join(' ');
  const tick=n=>{
    const num=n/unit,abs=Math.abs(num);
    const compact=abs>=1e9?(abs/1e9).toFixed(1)+'b':abs>=1e6?(abs/1e6).toFixed(1)+'m':abs>=1000?+(abs/1000).toFixed(2)+'k':+abs.toFixed(2);
    return (num<0?'−':'')+(key==='units'?'':'$')+compact;
  };
  let grid='';
  for(let v=low;v<=high+.001;v+=step){
    if(key==='units'&&v%1)continue;
    grid+=`<path d="M${left} ${y(v)} H${right}" stroke="${v===0?'#d6dceb':'#e8ebf3'}"/><text x="${left-11}" y="${y(v)+4}" text-anchor="end">${tick(v)}</text>`;
  }
  const n=width<420?3:width<550?4:6;
  for(let i=0;i<=n;i++){
    const j=Math.round((days-1)*i/n);
    grid+=`<text x="${x(j)}" y="${height-5}" text-anchor="${i===n?'end':'middle'}">${short(a.daily[j].date)}</text>`;
  }
  el.innerHTML=`<svg width="${width}" height="${height}" aria-hidden="true">
    <defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#4460ed" stop-opacity=".22"/><stop offset="1" stop-color="#4460ed" stop-opacity=".012"/></linearGradient></defs>${grid}
    <path d="${points(a.daily)}L${right} ${y(0)}H${left}Z" fill="url(#shade)"/>
    ${a.previous?'<path d="'+points(a.previous)+'" class="past"/>':''}
    <path d="${points(a.daily)}" class="line"/>
    <circle cx="${right}" cy="${y(a.daily.at(-1)[key])}" r="4.5" fill="#415be6" stroke="white" stroke-width="2"/>
    <g id="marker" visibility="hidden"><path stroke="#8096e5" stroke-dasharray="4 4" d="M0 10v${height-40}"/><circle cy="0" r="5" fill="#3853e3" stroke="white" stroke-width="2"/></g>
  </svg><div id="hit" role="slider" tabindex="0" aria-label="${t('Day','日期')}" aria-valuemin="1" aria-valuemax="${days}" aria-valuenow="${days}"></div><div id="tip" hidden></div>`;
  let index=days-1;
  const hit=$('#hit'),tip=$('#tip'),mark=$('#marker');
  function reveal(i){
    index=Math.min(days-1,Math.max(0,i));
    const row=a.daily[index],prev=a.previous?.[index];
    mark.setAttribute('visibility','visible');mark.setAttribute('transform','translate('+x(index)+',0)');
    mark.querySelector('circle').setAttribute('cy',y(row[key]));
    tip.innerHTML='<b>'+short(row.date)+' · '+show(row[key])+'</b>'+(prev?'<div>'+short(prev.date)+' · '+show(prev[key])+'</div>':'');
    tip.hidden=false;
    tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,x(index)-tip.offsetWidth/2))+'px';
    tip.style.top=(y(row[key])<78?y(row[key])+14:y(row[key])-68)+'px';
    hit.setAttribute('aria-valuenow',index+1);hit.setAttribute('aria-valuetext',tip.innerText);
  }
  hit.onpointermove=hit.onpointerdown=e=>reveal(Math.round((e.clientX-el.getBoundingClientRect().left-left)/(right-left)*(days-1)));
  hit.onblur=hit.onpointerleave=()=>{tip.hidden=true;mark.setAttribute('visibility','hidden');};
  hit.onfocus=()=>reveal(index);
  hit.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();reveal({ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:days-1}[e.key]);}};
}
function drawStock(){
  $('#stock').innerHTML=`<div class="row"><h2>${t('Stock watch','库存提醒')}</h2><b class="count">${a.restock.length}</b></div><p>${t('At or below the reorder point','已达或低于补货线')}</p>
   <div class="watch">${a.restock.slice(0,4).map(p=>`<button data-item="${esc(p.sku)}">${productImage(p.sku,isSample)}
   <span><b>${esc(p.name)}</b><small class="${!p.onHand?'out':''}">${p.onHand?t(integer(p.onHand)+' left · min '+integer(p.reorderAt),'剩 '+integer(p.onHand)+' 件 · 下限 '+integer(p.reorderAt)):t('Out of stock','已售罄')}</small></span>
   <strong>+${integer(p.order)}</strong>${icon('right',15)}</button>`).join('')||'<p class="blank">'+t('Every item is above its reorder point.','所有商品均高于补货线。')+'</p>'}</div>
   ${btn('stock',t('View restock list','查看补货清单')+icon('next',16),null,'soft')}`;
}
function drawProducts(){
  $('#products').innerHTML=`<div class="row toolbar"><h2>${atRisk?t('Restock list','补货清单'):t('Product performance','商品表现')}</h2>
  ${atRisk?btn('all',t('Show all','全部商品')):''}
  <label>${icon('search')}<input type="search" placeholder="${t('Search products','查找商品')}" aria-label="${t('Search products','查找商品')}" value="${esc(search)}"></label>
  <select id="sort" aria-label="${t('Sort by','排序方式')}">${[...keys,'order','name'].map(k=>`<option value="${k}" ${sort===k?'selected':''}>${k==='order'?t('Order quantity','补货数量'):k==='name'?t('Name A–Z','商品名称'):label(k)+' ↓'}</option>`).join('')}</select></div>
  <div id="table"></div>`;
  $('#products input').oninput=e=>{search=e.target.value;page=0;fillTable();};
  $('#sort').onchange=e=>{sort=e.target.value;page=0;fillTable();};
  fillTable();
}
function fillTable(){
  const rows=(atRisk?a.restock:a.products).filter(p=>
    [p.name,p.category,p.sku].some(s=>s.toLowerCase().includes(search.trim().toLowerCase())));
  rows.sort((p,q)=>sort==='name'?p.name.localeCompare(q.name):q[sort]-p[sort]);
  const max=Math.ceil(rows.length/8),start=page*8;
  $('#table').innerHTML=rows.length?`<div class="cols tablehead">
  <span>${t('Product','商品')}</span><span class="qty">${label('units')}</span><span class="amount">${label('revenue')}</span><span class="profit">${label('profit')}</span>
  <span class="left">${t('On hand','现存')}</span><span>${t('Restock','补货')}</span></div>
  ${rows.slice(start,start+8).map(p=>`<button class="cols item" data-item="${esc(p.sku)}">
  <span class="product">${productImage(p.sku,isSample)}<span><b>${esc(p.name)}</b><small>${esc(p.sku)} · ${esc(p.category)}</small></span></span>
  <span class="qty">${integer(p.units)}</span><span class="amount">${money(p.revenue)}</span>
  <span class="profit">${money(p.profit)}</span><span class="left">${integer(p.onHand)}</span>
  <span>${p.order?'<em>+'+integer(p.order)+'</em>':'—'}</span>${icon('right',15)}</button>`).join('')}
  <div class="pages"><span>${start+1}–${Math.min(rows.length,start+8)} / ${integer(rows.length)}</span>
  ${page>0?btn('prev',t('Previous','上一页')):''}${page+1<max?btn('next',t('Next','下一页')):''}</div>`:
  '<div class="blank">'+t('No matching products.','没有匹配商品。')+'</div>';
}
function popup(title,body){
  dialog.innerHTML=`<div class="row"><h2 id="title">${title}</h2><button data-act="close" aria-label="${t('Close','关闭')}">${icon('close',20)}</button></div>${body}`;
  dialog.showModal();
}
function item(sku) {
  const p=a.products.find(p=>p.sku===sku);
  const facts=[[t('Net sales','净销售额'),money(p.revenue)],[label('profit'),money(p.profit)],
  [t('Margin','毛利率'),p.revenue?(100*p.profit/p.revenue).toFixed(1)+'%':'—'],
  [label('units'),integer(p.units)],[t('Returned','退货件数'),integer(p.returns)],
  [t('On hand','现存'),integer(p.onHand)],[t('Reorder point','补货线'),integer(p.reorderAt)],[t('Target','目标库存'),integer(p.target)]];
  popup(esc(p.name),`<p>${esc(p.sku)} · ${esc(p.category)} · ${short(a.start)} – ${short(a.end)}</p>
    <dl>${facts.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}</dl>
    <p class="formula">${p.order?t('Restock '+integer(p.order)+' units. Target '+integer(p.target)+' minus '+integer(p.onHand)+' on hand.','补货 '+integer(p.order)+' 件。目标库存 '+integer(p.target)+' 减去现存 '+integer(p.onHand)+'。'):t('Above the reorder point. No restock suggested.','库存高于补货线，暂不建议补货。')}</p>`);
}
function guide(){
  const notes=zh?[
    ['试一试','选择“毛利”查看每日变化，再点任意商品查看退货、毛利率和建议补货量。样本是虚构的家居用品店。'],
    ['销售与退货','每行的净销量等于售出件数减退货件数。净销售额为净销量乘单价。毛利扣除相应货品成本，不含其他费用。'],
    ['对比日期','所选天数以销售文件最后一天结束。缺失日期按零处理。只有文件涵盖完整上期时才比较，且上期值必须大于零才显示百分比。'],
    ['库存','库存为商品表中的快照，不随销售区间变化。数量不高于补货线时，建议补到目标库存。'],
    ['导出','工作簿按当前品类和日期生成，包含概览、每日明细、商品和补货清单。搜索只影响网页。']
  ]:[
    ['Try the sample','Select Gross profit to change the chart. Choose a product to see its margin and restock calculation. Field & Form is a fictional homewares shop.'],
    ['Sales and returns','Units sold exclude returns. Net sales equal those units times the selling price. Gross profit deducts their product cost, before overheads.'],
    ['Date comparison','The range ends on the last sales date. Missing days count as zero. Comparison requires a full preceding period, with a positive baseline for percentages.'],
    ['Stock watch','Stock is a snapshot from the product file. Dates only affect sales. When stock reaches or falls below the reorder point, top up to the target.'],
    ['Export','Excel includes a summary, daily results, products and restock list for your dates and category. Search only filters the screen.']
  ];
  popup(t('How it works','使用说明'),notes.map(([h,body])=>'<h3>'+h+'</h3><p>'+body+'</p>').join(''));
}
function save(name,data,type) {
  const url=URL.createObjectURL(new Blob([data],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),12000);
}
function replace(store,sample){
  model=store;isSample=sample;search='';page=0;atRisk=false;category='';days=30;key=sort='revenue';dialog.close();render();
}
function importData(){
  popup(t('Import store data','导入商店数据'),`<p>${t('Use two UTF-8 CSV files, up to 5 MiB and 5,000 rows each. Download the examples for exact column names.','请选择两个 UTF-8 CSV 文件，每个最多 5 MiB、5,000 行。下载示例可查看所需列名。')}</p>
  <form><label>${t('1. Products and stock','1. 商品与库存')}<input id="catalog" type="file" accept=".csv,.tsv" required></label>${btn('products',t('Example products.csv','示例 products.csv'),'download')}
  <label>${t('2. Sales and returns','2. 销售与退货')}<input id="ledger" type="file" accept=".csv,.tsv" required></label>${btn('sales',t('Example sales.csv','示例 sales.csv'),'download')}
  <p>${t('Files stay on your device. Reload to clear them.','文件仅在本机处理，刷新后清除。')}</p>
  <p id="error" role="alert"></p><button class="primary">${t('Load dashboard','查看分析')}</button></form>`);
  async function read(input) {
    const f=$(input).files[0];
    if(f.size>5242880)throw Error('5 MiB maximum');
    return new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
  }
  $('form').onsubmit=async e=>{
    e.preventDefault();const form=e.target;
    try{
      const [p,s]=await Promise.all([read('#catalog'),read('#ledger')]);
      if(form.isConnected && dialog.open)replace(load(p,s),false);
    }catch(err){if(form.isConnected)$('#error').textContent=t('Check your file. ','请核对文件和列名。')+err.message;}
  };
}
const actions={
  guide,import:importData,close:()=>dialog.close(),lang:()=>{zh=!zh;render();},
  export:()=>save('ShopScope-'+a.end+'.xlsx',ShopXlsx.encode(report(a,zh)),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'),
  products:()=>save('products.csv',products,'text/csv'),sales:()=>save('sales.csv',sales,'text/csv'),
  reset:()=>replace(load(products,sales),true),
  stock:()=>{atRisk=true;search='';sort='order';page=0;drawProducts();$('#products').scrollIntoView({block:'start'});},
  all:()=>{atRisk=false;search='';sort='revenue';page=0;drawProducts();},
  next:()=>{page++;fillTable();},prev:()=>{page--;fillTable();}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.act)actions[b.dataset.act]();
  if(b.dataset.key){key=b.dataset.key;drawOverview();}
  if(b.dataset.item)item(b.dataset.item);
});
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren();});
render();
new ResizeObserver(drawChart).observe($('#overview'));
})();
