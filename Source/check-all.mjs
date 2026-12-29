// npm run check. Independent suites run side by side. All of them always run,
// and any failure fails the whole check.
import {spawn} from 'node:child_process';
const suites={'Walk, map and links':['check.mjs'],'Scooter':['check.mjs','rides','scooter'],'Golf cart':['check.mjs','rides','cart'],'Camera, wide':['check.mjs','camera','wide'],'Camera, phone':['check.mjs','camera','phone'],'Shrubs, wide':['check.mjs','camera','wide-shrubs'],'Shrubs, phone':['check.mjs','camera','phone-shrubs'],'Ride models':['models-check.mjs'],'Character riding':['visitor-run.mjs'],'Man':['people-check.mjs','man'],'Woman':['people-check.mjs','woman'],'Quality rule':['quality-check.mjs'],'Speed readout':['perf-check.mjs'],'Phone layout':['phone-check.mjs'],'Search':['search-check.mjs']};
const start=Date.now(),results=await Promise.all(Object.entries(suites).map(([name,args])=>new Promise(done=>{
  const p=spawn(process.execPath,args,{stdio:['ignore','pipe','pipe']});let text='';
  for(const s of [p.stdout,p.stderr])s.on('data',d=>text+=d);
  p.on('close',code=>{console.log(`\n== ${name} · ${code?'FAILED':'passed'} · ${((Date.now()-start)/1000).toFixed(1)} s\n${text.trim()}`);done(code)});
})));
const failed=results.filter(Boolean).length;
console.log(failed?`\n${failed} of ${results.length} suites failed.`:`\nAll ${results.length} suites passed in ${((Date.now()-start)/1000).toFixed(0)} s.`);
process.exit(failed?1:0);
