// Rebuild the fictional store and its offline browser fixture. No live store data.
const fs = require('node:fs'), path = require('node:path');
const products = fs.readFileSync(path.join(__dirname,'products.csv'),'utf8').replace(/\r\n/g,'\n');
const prices = [[32,12],[149,68],[22,9],[39,14],[49,21],[86,35],[62,26],[16,7],[18,8],[25,10],[37,13],[44,18]];
let seed=72042;
function next(){seed=(seed*16807)%2147483647;return seed/2147483647;}
const rows=['date,sku,units,returned,unit_price,unit_cost'];
for(let i=0;i<60;i++){
  const day=new Date(Date.UTC(2026,8,2+i));
  const factor=[1.35,.68,.86,.96,1.14,1.28,1.52][day.getUTCDay()]*(i>29?1.18:1);
  prices.forEach(([price,cost],j)=>{
    const q=Math.floor(next()*factor*[5.5,1.9,4,4.2,3,1.8,2.5,3,3,3,2.6,2.2][j]);
    if(q)rows.push([day.toISOString().slice(0,10),'FF-'+String(j+1).padStart(2,'0'),q,next()<.06?1:0,price,cost].join(','));
  });
}
const sales=rows.join('\n')+'\n';
fs.writeFileSync(path.join(__dirname,'sales.csv'),sales);
fs.writeFileSync(path.join(__dirname,'../src/sample.js'),'globalThis.sampleStore='+JSON.stringify({products,sales}).replace(/</g,'\\u003c')+';\n');
