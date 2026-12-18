'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {load,analyse,report}=require('../src/analysis.js');
require('../src/sample.js');
const header='date,sku,units,returned,unit_price,unit_cost\n';
const catalog='sku,product,category,on_hand,reorder_at,target\nA,"Cup, large",Home,4,4,9\nB,Book,Desk,7,4,8';
const sample=load(sampleStore.products,sampleStore.sales);
const examine=(text,cat='')=>analyse(load(catalog,header+text),7,cat);

test('fixed demonstration values reconcile with daily and product detail',()=>{
  const a=analyse(sample);
  assert.equal(a.start,'2026-10-02');assert.equal(a.end,'2026-10-31');
  assert.deepEqual(a.total,{revenue:2085900,profit:1238700,units:528,returns:17});
  assert.equal(a.restock.length,4);
  for(const k of Object.keys(a.total)){
    for(const rows of [a.products,a.daily]){
      assert.equal(rows.reduce((n,row)=>n+row[k],0),a.total[k]);
    }
    assert.equal(a.previous.reduce((n,row)=>n+row[k],0),a.prior[k]);
  }
});
test('sample files are identical to embedded data',()=>{
  for(const [name,text] of Object.entries(sampleStore)){
    const csv=fs.readFileSync(path.join(__dirname,'../examples/',name+'.csv'),'utf8');
    assert.equal(csv.replace(/\r\n/g,'\n'),text);
  }
});
test('sales, returns and negative margin use integer cents',()=>{
  const a=examine('2025-03-11,A,4,1,0.10,0.11\n2025-03-11,A,2,2,10.00,1');
  assert.deepEqual(a.total,{units:3,returns:3,revenue:30,profit:-3});
  assert.equal(a.products[0].name,'Cup, large');
  assert.equal(a.prior,null);assert.ok(a.partial);
  assert.equal(a.restock[0].order,5);
});
test('zero sales leave the catalogue and the reorder point intact',()=>{
  const a=examine('2025-03-01,B,1,0,75,0','Home');
  assert.equal(a.total.revenue,0);assert.equal(a.restock.length,1);
  assert.equal(a.products[0].name,'Cup, large');
  assert.equal(report(a,true)[3].rows[0][6],5);
});
test('the range uses the final ledger date, including when filtering',()=>{
  const a=examine('2024-02-23,A,1,0,3,2\n2024-02-29,A,1,0,7,0\n2024-03-01,A,2,0,3,1\n2024-03-07,B,1,0,9,2','Home');
  assert.equal(a.start,'2024-03-01');assert.equal(a.end,'2024-03-07');
  assert.equal(a.prior.revenue,1000);assert.equal(a.total.revenue,600);
  assert.equal(a.daily.at(-1).units,0);
});
test('bad dates, invalid amounts, duplicates in the catalogue and unknown products stop the import',()=>{
  for(const line of ['2025-02-29,A,1,0,3,2','2026-01-02,A,2,3,7,1','2026-01-02,A,1,0,1.234,0',
    '2026-01-02,C,1,0,3,2','2026-01-02,A,1,0,-9,5','2026-01-02,A,9999999,0,9999999,3'])
    assert.throws(()=>examine(line));
  assert.throws(()=>load(catalog+'\nA,Duplicate,Home,1,2,3',sampleStore.sales),/Repeated SKU/);
  assert.throws(()=>load(catalog.replace('4,4,9','4,4,4'),sampleStore.sales),/target/);
  assert.throws(()=>analyse(sample,15));
  assert.throws(()=>analyse(sample,30,'Not a category'));
});
test('CLI emits the same JSON as the standalone library',()=>{
  const result=execFileSync(process.execPath,['cli.js','examples/products.csv','examples/sales.csv','14','Home'],{cwd:path.join(__dirname,'..')});
  assert.deepEqual(JSON.parse(result),analyse(sample,14,'Home'));
});
