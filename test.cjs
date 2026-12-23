const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/index.html','utf8'),script=html.split('<script>')[1].split('</script>')[0];
new vm.Script(script);
const ctx={};vm.createContext(ctx);vm.runInContext(script.split('const $=')[0]+';this.compute=compute;',ctx);
let games=0;
for(let n=2;n<=64;n++)for(let trial=0;trial<5;trial++){
 const teams=Array.from({length:n},(_,i)=>'Équipe '+i),results={};let v;
 for(let round=0;round<8;round++){
  v=ctx.compute(teams,results);if(v.complete)break;
  const ready=v.matches.filter(m=>m.playable&&!m.r);assert(ready.length>0);
  for(const m of ready){const win=Math.random()>.5;results[m.id]={a:m.a,b:m.b,x:win?3:1,y:win?1:3};games++;}
 }
 assert(v.complete,'Tournament '+n+' must finish');assert.equal(v.ranking.length,n);assert.equal(new Set(v.ranking.map(r=>r.team)).size,n);assert.deepEqual(Array.from(v.ranking,r=>r.place),Array.from({length:n},(_,i)=>i+1));
 // The main bracket pairs as many first-round byes with played winners as possible.
 if(v.rounds.length>1){
  const firstRound=v.rounds[0][0].matches;
  const played=firstRound.filter(m=>m.playable).length;
  const exempted=new Set(firstRound.filter(m=>!m.playable).map(m=>m.w));
  const mixed=v.rounds[1][0].matches.filter(m=>exempted.has(m.a)!==exempted.has(m.b));
  assert.equal(mixed.length,Math.min(played,exempted.size),'Second-round pairings for '+n);
 }
 // Each group's displayed range must match its teams' final real places, including byes.
 for(const groups of v.rounds)for(const g of groups){
  const members=g.matches.flatMap(m=>[m.a,m.b]).filter(t=>t!=null);
  const places=v.ranking.filter(r=>members.includes(r.team)).map(r=>r.place);
  assert.equal(g.placeHigh-g.placeLow+1,members.length);
  if(places.length){assert.equal(g.placeLow,Math.min(...places));assert.equal(g.placeHigh,Math.max(...places));}
 }
 // Each round assigns consecutive automatic table numbers (1..k) to real matches only.
 for(const groups of v.rounds){
  let nextTable=1;
  for(const g of groups)for(const m of g.matches){
   if(m.hasTable){assert.equal(m.table,nextTable++);assert(m.r,'Real match must be played');}
   else{assert.equal(m.table,null);assert.equal(m.r,null);}
  }
 }
 // Correct the first result; downstream scores involving changed teams must be invalid, while table numbers stay stable.
 const tablesBefore=v.matches.map(m=>[m.id,m.table]);
 const first=v.matches.find(m=>m.r);results[first.id]={...first.r,x:first.r.y,y:first.r.x};const changed=ctx.compute(teams,results);if(n>2){assert(!changed.complete);assert(changed.matches.some(m=>m.playable&&!m.r));}else assert(changed.complete);
 assert.deepEqual(changed.matches.map(m=>[m.id,m.table]),tablesBefore);
 // With a fixed number of available tables, assignments wrap across 1..tableCount per round.
 for(const cap of [1,3,8]){
  const capped=ctx.compute(teams,results,true,cap);
  for(const groups of capped.rounds){
   let idx=0;
   for(const g of groups)for(const m of g.matches){
    if(m.hasTable)assert.equal(m.table,(idx++%cap)+1);
    else assert.equal(m.table,null);
   }
  }
 }
}
console.log('PASS: 315 complete tournaments (2–64 teams), '+games+' scored matches, full unique rankings, and correction invalidation.');
