// Gelegenheitsspieler: eine Entscheidung alle 5 Sekunden, nicht optimal. Zeigt Leerläufe. Aufruf: node tests/casual.mjs [Minuten]
const G=await import('../js/engine.js');const {UPGRADES,CHAINS}=await import('../js/data/upgrades.js');const {R_NODES}=await import('../js/data/trees.js');
const ev=[],m=()=>G.S.t/60;let idle=0,acts=0,buys={};
G.on((t,d)=>{if(t==='unlock')ev.push([m(),'Abteilung '+d.name]);if(t==='rebirth')ev.push([m(),'Wiedergeburt '+G.S.rb]);if(t==='eks')eks++;if(t==='prestige')ev.push([m(),'PRESTIGE'])});let eks=0;
G.setState(G.fresh());let f=0,lastDec=0,firstMsn=0;
while(G.S.t<(+process.argv[2]||90)*60){const mi=m();if(G.S.t%1<.5&&mi<6||G.S.t%4<.5)G.click();G.tick(.5);
 if(G.S.t%10<.5&&G.S.t%60<30)Math.random()<.7?G.catchOrb():G.missOrb();if(G.S.t-lastDec<5)continue;lastDec=G.S.t; // alle 5 s eine Entscheidung
 let did=0;if(G.canAscend()){G.ascend();ev.push([m(),'AUFSTIEG']);for(const x of G.TREES.at[0])G.buyNode('at',x.id);G.pickLaw(G.S.offer[0]);continue}if(G.canPrestige()){G.prestige();for(let i=0;i<9;i++)for(const x of G.TREES.pt[0])G.buyNode('pt',x.id);G.pickLaw(G.S.offer[0]);continue}{const x=G.step();if(x?.done){ev.push([m(),'  Ziel: '+x.text]);G.claimStep();continue}}for(const c of CHAINS)if(G.chainOpen(c))G.S.chn[c.id].on=1;if(G.S.unl[7]&&Math.random()<.2){G.buyMachine(Math.random()*10|0,3);for(let i=0;i<10;i++)G.fuse(i)}if(G.S.unl[8])G.unlockAuto('b1');if(Math.random()<.1)G.hireMgr(1);if(Math.random()<.2)G.evolve(1+(Math.random()*8|0),1);for(let k=0;k<3;k++)if(G.claimMission(k)){did=1;break}
 const n=G.rbGain();if(!did&&n&&G.S.runT>300){G.rebirth();for(const x of G.TREES.rt[0])G.buyNode('rt',x.id);G.pickLaw(G.S.offer[Math.random()*3|0]);did=1}
 if(!did&&Math.random()<.35){const us=UPGRADES.filter(u=>G.upVisible(u)&&G.upOffer(u,1).ok);if(us.length){G.buyUp(us[Math.random()*us.length|0].id,'max');did=1}}
 if(!did&&Math.random()<.2){const r=Object.keys(R_NODES).find(i=>G.rsState(i).ok);if(r){G.buyRs(r);did=1}}
 if(!did&&Math.random()<.1&&G.chestOpen(0)&&G.chestMax(0)>5){G.draw(0,5);did=1}
 if(!did){const d=[...Array(26).keys()].map(i=>i+1).filter(d=>G.active(d));const x=Math.random()<.5?1:d[Math.random()*d.length|0];for(let t=4;t>=0&&!did;t--)if(G.buyProd(x,t,'max'))did=1;if(!did)for(let i=0;i<3&&!did;i++)did=G.buyDu(x,i,'max')}
 if(did)acts++;
}
let p=0;for(const [t,n] of ev){console.log(t.toFixed(1).padStart(5)+' min  (Pause '+(t-p).toFixed(1)+')  '+n);p=t}
console.log('Entscheidungen',acts,'E',G.L().toFixed(1),'Wiedergeburten',G.S.rb,'WG-Bonus',10**G.rebirthLog(G.S.rb),'Missionen',G.S.msn.n,'Ekstasen',eks,'Erfolge',Object.keys(G.S.ach).length);
