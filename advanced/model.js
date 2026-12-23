// One set of calculations for game profiles, season cards, comparisons and rankings.
(() => {
'use strict';
const definitions = [
 ['GmSc','Game Score','GmSc','Box score production. Rewards scoring, playmaking and defense. Misses, fouls and turnovers cost points.'],
 ['PER','PER estimate','PER*','Pace-adjusted production per minute. The available rosters average 15, weighted by minutes. Local estimate.'],
 ['USG%','Usage estimate','USG%','Estimated share of team plays a player finishes with a shot, free throws or turnover while on court.','neutral'],
 ['AST/TO','Assists per turnover','AST/TO','Assists for each turnover. With zero turnovers, there’s no ratio to display.'],
 ['TOV%','Turnover rate','TOV%','Turnovers per 100 plays finished by the player. Lower is better.','low'],
 ['3PAr','Three-point rate','3PAr','Share of field goal attempts taken from three. Describes shot selection.','neutral'],
 ['FTr','Free throw rate','FTr','Free throw attempts per 100 field goal attempts. Can exceed 100%.','neutral'],
 ['DeFG%','Guarded eFG%','DeFG%','Opponent shooting on assigned attempts, with extra weight for threes. Lower is better.'],
 ['STOCKS','Steals + blocks','STOCKS','Steals and blocks combined.']
];
const info=Object.fromEntries(definitions.map(([key,label,short,help,type])=>[key,{
 label,short,help,low:type==='low'||key==='DeFG%',neutral:type==='neutral',
 percent:key.endsWith('%')||key==='3PAr'||key==='FTr'
}]));
const finite=Number.isFinite;
const round=(x,n=10)=>finite(x)?Math.sign(x)*Math.round((Math.abs(x)+1e-10)*n)/n:null;
const ratio=(x,y,m=100)=>finite(x)&&finite(y)&&y>0?x*m/y:null;
const total=(rows,fn)=>rows.length && rows.every(r=>finite(fn(r)))?rows.reduce((sum,r)=>sum+fn(r),0):null;
function format(line,key,mode) {
 const x=line?.[key];
 if(!finite(x))return '–';
 return x.toFixed(key==='AST/TO'?2:key==='STOCKS'&&mode!=='avg'?0:1)+(info[key].percent?'%':'');
}
const seconds=s=>typeof s==='string'&&/^\d+:[0-5]\d$/.test(s)?s.split(':').reduce((a,b)=>60*a+Number(b),0):null;
const known=(r,keys)=>keys.split(' ').every(k=>finite(r?.[k]));
const plays=r=>known(r,'FGA FTA TO')?r.FGA+.44*r.FTA+r.TO:null;
function gameScore(s){
 if(!known(s,'PTS FGM FGA FTA FTM ORB DRB STL AST BLK PF TO'))return null;
 return (10*s.PTS+4*s.FGM-7*s.FGA-4*(s.FTA-s.FTM)+7*s.ORB+3*s.DRB+
         10*s.STL+7*s.AST+7*s.BLK-4*s.PF-10*s.TO)/10;
}
function defendedThrees(g){
 if(finite(g.D3PM))return g.D3PM;
 return /^\d+\/\d+$/.test(g.D3)?Number(g.D3.split('/')[0]):null;
}
function metrics(rows){
 const sum=k=>total(rows,r=>r[k]);
 const ends=total(rows,plays),shots=sum('FGA'),ts=total(rows,r=>seconds(r.MIN));
 const teamEnds=total(rows,r=>plays(r.match.teamLine));
 const length=total(rows,r=>{
   const {teamLine,onCourt=5}=r.match;
   const sec=seconds(teamLine?.MIN);
   return sec>0 && onCourt>0 ? sec/onCourt : null;
 });
 const threes=total(rows,defendedThrees),made=sum('DFGM');
 const defended=finite(threes)&&finite(made)?made+threes/2:null;
 const losses=sum('TO');
 return {
   GmSc:round(total(rows,gameScore)),
   'USG%':ts>0&&teamEnds>0&&length>0&&finite(ends)?round(100*ends*length/(ts*teamEnds)):null,
   'AST/TO':round(ratio(sum('AST'),losses,1),100),
   'TOV%':round(ratio(losses,ends)),
   '3PAr':round(ratio(sum('3PA'),shots)),
   FTr:round(ratio(sum('FTA'),shots)),
   'DeFG%':round(ratio(defended,sum('DFGA'))),
   STOCKS:total(rows,r=>known(r,'STL BLK')?r.STL+r.BLK:null)
 };
}
// Hollinger/Basketball Reference coefficients. Local team possessions per game
// minute proxy pace. Use a common season baseline for game and season values.
function per(players){
 const matches=new Map();
 const entries=players.flatMap(p=>p.games.map(g=>{
   const key=p.team+'/'+g.game;
   matches.set(key,{team:p.team,line:g.match.teamLine,count:g.match.onCourt??5});
   return {g,p};
 }));
 const all=[...matches.values()];
 const keys='PTS FGM AST FGA FTA FTM REB ORB TO PF';
 if(!all.length||all.some(m=>!known(m.line,keys)||!(seconds(m.line.MIN)>0)||m.count<=0))return;
 if(entries.some(({g})=>!known(g,keys+' STL BLK 3PM DRB')||!finite(seconds(g.MIN))))return;
 const group=list=>{
  const totals=Object.fromEntries(keys.split(' ').map(k=>[k,total(list,m=>m.line[k])]));
  const poss=plays(totals)-totals.ORB;
  return {...totals,poss,pace:poss/total(list,m=>seconds(m.line.MIN)/m.count)};
 };
 const lg=group(all);
 if(!(lg.poss>0&&lg.REB>0&&lg.FGM>0&&lg.PTS>0))return;
 const v=lg.PTS/lg.poss, d=(lg.REB-lg.ORB)/lg.REB;
 const factor=2/3-.25*(lg.AST/lg.FGM)*(lg.FTM/lg.FGM);
 if(!lg.PF&&lg.FTA)return;
 const foul=lg.PF?(lg.FTM-.44*lg.FTA*v)/lg.PF:0;
 const teams=new Map(all.map(m=>[m.team,null]));
 for(const team of teams.keys()){
   const t=group(all.filter(m=>m.team===team));
   if(!(t.FGM>0&&t.pace>0))return;
   teams.set(team,{assist:t.AST/t.FGM,adjust:lg.pace/t.pace});
 }
 const values=new Map();
 for(const {p,g} of entries){
   const {assist,adjust}=teams.get(p.team);
   const made=g['3PM']+2/3*g.AST+(2-factor*assist)*g.FGM+g.FTM*(1-assist/6);
   const missed=d*(g.FGA-g.FGM)+.44*(.44+.56*d)*(g.FTA-g.FTM);
   const gained=(1-d)*g.DRB+d*(g.ORB+g.BLK)+g.STL;
   values.set(g,adjust*(made+v*(gained-g.TO-missed)-g.PF*foul));
 }
 const base=total(entries,e=>values.get(e.g));
 if(!(base>0))return;
 const norm=15*total(entries,e=>seconds(e.g.MIN))/base;
 for(const p of players){
   for(const g of p.games)g.PER=round(ratio(values.get(g),seconds(g.MIN),norm));
   p.total.PER=p.avg.PER=round(ratio(total(p.games,g=>values.get(g)),total(p.games,g=>seconds(g.MIN)),norm));
 }
}
function enrich(players){
 for(const p of players){
  for(const g of p.games)Object.assign(g,metrics([g]),{PER:null});
  const stats=metrics(p.games);
  Object.assign(p.total,stats,{PER:null});
  Object.assign(p.avg,stats,{PER:null});
  for(const k of ['GmSc','STOCKS'])if(finite(stats[k]))p.avg[k]=round(stats[k]/p.games.length);
 }
 per(players);
 return players;
}
function ladder(players){
 const games=players.flatMap(p=>p.games);
 const dated=games.every(g=>/^\d{4}-\d\d-\d\d$/.test(g.match.date)&&finite(Date.parse(g.match.date)));
 const week=g=>dated?Math.floor((Date.parse(g.match.date)/86400000+4)/7):g.game;
 const weeks=[...new Set(games.map(week))].sort((a,b)=>a-b);
 let last=new Map();
 return weeks.map(w=>{
   const rows=[];
   for(const p of players){
    const played=p.games.filter(g=>week(g)<=w);
    if(!played.length)continue;
    const score=round(total(played,g=>g.GmSc));
    rows.push({p,played,score,place:null,move:null});
   }
   rows.sort((a,b)=>(a.score===null)-(b.score===null)||b.score-a.score||a.p.name.localeCompare(b.p.name)||a.p.id.localeCompare(b.p.id));
   rows.forEach((r,i)=>{
     if(r.score==null)return;
     r.place=i&&r.score===rows[i-1].score?rows[i-1].place:i+1;
     r.tied=r.score===rows[i-1]?.score||r.score===rows[i+1]?.score;
     if(last.has(r.p.id))r.move=last.get(r.p.id)-r.place;
   });
   last=new Map(rows.filter(r=>r.place).map(r=>[r.p.id,r.place]));
   const date=dated?new Date((7*w-4)*86400000).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):null;
   return {rows,label:dated?'Week of '+date:'Round '+(w+1)};
 });
}
window.Advanced={info,format,enrich,ladder};
})();
