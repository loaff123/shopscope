#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const {load,analyse,report}=require('./src/analysis.js');
const {encode}=require('./src/xlsx.js');
function read(path){
  if(fs.statSync(path).size>5242880)throw Error('Maximum 5 MiB per CSV');
  return new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(path));
}
try {
  const [catalog,ledger,days='30',category='',output,...extra]=process.argv.slice(2);
  if(!ledger||extra.length||(output&&!/\.xlsx$/i.test(output)))
    throw Error('node cli.js products.csv sales.csv [7|14|30] [category or *] [report.xlsx]');
  const result=analyse(load(read(catalog),read(ledger)),Number(days),category==='*'?'':category);
  if(output)fs.writeFileSync(output,encode(report(result)),{flag:'wx'});
  else console.log(JSON.stringify(result,null,2));
} catch (e) {
  console.error(e.code==='EEXIST'?'Choose a new output file.':e.message);
  process.exitCode=1;
}
