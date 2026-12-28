// Gelegenheitsspieler: eine Entscheidung alle 5 Sekunden, nicht optimal. Zeigt Leerläufe. Aufruf: node tests/casual.mjs [Minuten]
const G=await import('../js/engine.js');const X=await import('../js/extras.js'),N=await import('../js/kern.js'),M=await import('../js/multi.js');await import('../js/story.js');const {AREAS}=await import('../js/data/departments.js');const {CHAINS}=await import('../js/data/upgrades.js');const {R_NODES}=await import('../js/data/trees.js');
const ev=[],m=()=>G.S.t/60;let idle=0,acts=0,buys={};
G.on((t,d)=>{if(t==='unlock')ev.push([m(),'Abteilung '+d.name]);if(t==='rebirth')ev.push([m(),'Wiedergeburt '+G.S.rb]);if(t==='eks')eks++;if(t==='prestige')ev.push([m(),'PRESTIGE'])});let eks=0;
{const s=G.fresh(),n=+process.env.ASC||0;if(n){s.asc=n;s.u=1+Math.floor(n/3);s.ap=n*(n+3)/2;s.ct.pr=7*n;s.ct.rb=1e9;s.best=100;for(let i=0;i<120+n*15;i++)s.rel[(i*7)%290]=2+n}G.setState(s);if(n)for(let j=0;j<9;j++)for(const x of G.TREES.at[0])G.buyNode('at',x.id);} // ASC=n: Start nach n Aufstiegen
let peak=0;const tr=[];const cal=[];let f=0,lastDec=0,firstMsn=0;
while(G.S.t<(+process.argv[2]||90)*60){const mi=m();if(G.S.t%1<.5&&mi<6||G.S.t%4<.5)G.click();G.tick(.5);
 if(G.S.t%10<.5&&G.S.t%60<30)Math.random()<.7?G.catchOrb():G.missOrb();if(G.S.t-lastDec<5)continue;lastDec=G.S.t; // alle 5 s eine Entscheidung
 let did=0;if(G.ascIn()===2)G.S.x.boss.ub[G.S.u]=1;if(X.offer())X.choose(X.offer()[0]);if(Math.random()<.25){const a=Math.random()*8|0,b=Math.random()*8|0;N.react([a,b]);X.ALL.kern()}if(Math.random()<.06&&G.uniOpen()){for(let i=0;i<4;i++)M.gather();X.ALL.multi();X.ALL.mats();M.buildGate();if(G.S.m.ev)M.evAct('ok');if(M.bossReady(G.cu())){G.S.m.core++;M.W(G.cu()).ch=G.S.t+900;M.W(G.cu()).r[2]+=4}M.buyBm()}X.ALL.pb();if(Math.random()<.05){X.collide();X.dig(Math.random()*25|0);X.feed();X.hug();X.ignite();if(G.S.ct.rb&&G.S.x.pet.kind<0)X.adopt(1,'');for(let i=0;i<3;i++){X.land(i);X.send(i,1)}if(G.S.unl[3])X.mix(Math.random()*8|0,Math.random()*8|0);if(X.bossReady()&&Math.random()<.5){G.S.x.boss.n++;G.S.x.boss.cd=G.S.t+600;G.burst(900);G.draw(0,1,true)}if(G.S.unl[9])X.addPlanet(3,'');X.buildMega();if(!G.S.x.pair[1]&&G.S.unl[3]){X.setPair(2);X.setPair(3)}if(X.bankOpen()&&X.shop(0)){}}
 if(process.env.CAL){G.CAL.free=true;peak=Math.max(peak,G.L());if(process.env.TR&&G.S.prT%(+process.env.TR)<5)tr.push(`${G.S.pr}@${(G.S.prT/60).toFixed(0)}:${peak.toFixed(0)}`);const T=G.S.asc?40:[10,20,30,50,70,90,110][G.S.pr]||110;if(G.S.prT>T*60){if(process.env.DBG)console.log('p'+G.S.pr,'peak',peak.toFixed(0),'rb',G.S.rb.toExponential(1),'rbt',G.S.rbt.toExponential(1),'run',G.S.ct.run,'runT',G.S.runT.toFixed(0),'E',G.L().toFixed(1),'auto',JSON.stringify(G.S.auto),'own',G.S.own[1].join('/'),'rt',Object.keys(G.S.rt).join(' '));cal.push(`a${G.S.asc}p${G.S.pr}:${peak.toFixed(0)}`);peak=0;G.S.rb=Math.max(G.S.rb,100);G.S.pr>=6+G.ascIn()?G.ascend():G.prestige();continue}}
 else if(G.canAscend()){G.ascend();ev.push([m(),'AUFSTIEG']);for(const x of G.TREES.at[0])G.buyNode('at',x.id);continue}if(!process.env.CAL&&G.canPrestige()){G.prestige();continue}for(const c of CHAINS)if(G.chainOpen(c))G.S.chn[c.id].on=1;if(G.S.unl[7]&&Math.random()<.2){G.buyMachine(Math.random()*10|0,3);for(let i=0;i<10;i++)G.fuse(i)}if(G.S.ct.rb){G.unlockAuto('b1')};if(Math.random()<.1)G.hireMgr(AREAS[Math.random()*9|0].id);if(Math.random()<.2)G.evolve(AREAS[Math.random()*9|0].id,1);
 const n=G.rbGain();if(!did&&n&&G.S.runT>300){G.rebirth();did=1}
 if(G.S.rb&&Math.random()<.2)for(const x of G.TREES.rt[0])if(G.nodeState('rt',x).cost<=G.S.rb*.6)G.buyNode('rt',x.id);
 if(!did&&Math.random()<.4)did=G.runSk(1,6);
 if(!did&&Math.random()<.2){const r=Object.keys(R_NODES).find(i=>G.rsState(i).ok);if(r){G.buyRs(r);did=1}}
 if(!did&&Math.random()<.1&&G.chestOpen(0)&&G.chestMax(0)>5){G.draw(0,5);did=1}
 if(!did){const d=AREAS.map(a=>a.id).filter(d=>G.active(d));const x=Math.random()<.5?1:d[Math.random()*d.length|0];for(let t=G.S.own[x].length-1;t>=0&&!did;t--)if(G.buyProd(x,t,'max'))did=1;if(!did)for(let i=0;i<3&&!did;i++)did=G.buyDu(x,i,'max')}
 if(did)acts++;
}
let p=0;for(const [t,n] of ev){console.log(t.toFixed(1).padStart(5)+' min  (Pause '+(t-p).toFixed(1)+')  '+n);p=t}
console.log('Entscheidungen',acts,'E',G.L().toFixed(1),'Wiedergeburten',G.S.rb,'WG-Bonus',10**G.rebirthLog(G.S.rb),'Ekstasen',eks,'Erfolge',Object.keys(G.S.ach).length);

if(cal.length)console.log('CAL',cal.join(' '));
if(tr.length)console.log('TR',tr.join(' '));
