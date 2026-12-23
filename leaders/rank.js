(() => {
'use strict';
const groups={
 'Box score':[
  ['PTS','Points','PPG'],['REB','Rebounds','RPG'],['AST','Assists','APG'],['STL','Steals','SPG'],['BLK','Blocks','BPG'],
  ['TO','Turnovers','TOV'],['PF','Personal fouls'],['+/-','Plus/minus'],['MIN','Minutes','MPG'],['GP','Games played']
 ],
 'Shooting':[
  ['FG%','Field goal %'],['3P%','Three-point %'],['FT%','Free throw %'],['2P%','Two-point %'],['eFG%','Effective FG %'],['TS%','True shooting %'],
  ['FGM','Field goals made'],['FGA','Field goal attempts'],['3PM','Threes made'],['3PA','Threes attempted'],
  ['2PM','Twos made'],['2PA','Twos attempted'],['FTM','Free throws made'],['FTA','Free throw attempts']
 ],
 'Defense':[
  ['DFG%','Guarded FG %'],['DFGM','Makes allowed'],['DFGA','Shots guarded'],['MISS','Guarded misses','MISS'],
  ['D2','Guarded twos %','D2%'],['D3','Guarded threes %','D3%'],['DRB','Defensive rebounds']
 ],
 'Splits':[['H1','First half points'],['H2','Second half points'],['PITP','Points in paint'],['ORB','Offensive rebounds']],
 'Film grades':[['DScore','Defense /100','DEF'],['Position','Positioning /40','POS'],['Contest','Contests /25','CON'],['Stops','Stops /20','STP'],['Result','Shot results /15','RES']]
};
const extras=window.Advanced?.info||{};
if(Object.keys(extras).length)groups.Advanced=Object.entries(extras).map(([k,v])=>[k,v.label,v.short]);
const lower=new Set(['TO','PF','DFG%','D2','D3']);
for(const k in extras)if(extras[k].low)lower.add(k);
const stats=Object.values(groups).flat().map(([key,label,short])=>({key,label,short:short||key,low:lower.has(key)}));
const grade=key=>groups['Film grades'].some(([id])=>key===id);
const rate=key=>extras[key]?.percent||key.endsWith('%')||key==='D2'||key==='D3';
const fixed=n=>Math.sign(n)*Math.round((Math.abs(n)+1e-10)*10)/10;
function metric(line,key){
  const x=line[key];
  if(x==null || x==='') return null;
  if(key==='MIN' && typeof x==='string'){
    if(!/^\d+:[0-5]\d$/.test(x))return null;
    const [m,s]=x.split(':').map(Number);
    return 60*m+s;
  }
  if(key==='D2'||key==='D3'){
    const [m,a]=String(x).split('/').map(Number);
    return a && Number.isFinite(m)?fixed(100*m/a):null;
  }
  if(extras[key])return Number.isFinite(x)?x:null;
  return Number.isFinite(x)?fixed(x):null;
}
function format(line,key,mode){
  if(extras[key])return window.Advanced.format(line,key,mode);
  const v=metric(line,key);
  if(v==null)return '–';
  if(key==='MIN'&&typeof line[key]==='string')return line[key];
  if(rate(key))return v.toFixed(1)+'%';
  return (key==='+/-' && v>0?'+':'')+(mode==='avg'&&key!=='GP'&&!grade(key)?v.toFixed(1):String(v));
}
function gameId(p,g){return p.team+'/'+g.match.id}
function sample(row,key){
  const line=row.g||row.p.total;
  if(key==='AST/TO'&&[line.AST,line.TO].every(Number.isFinite))return line.AST+' AST · '+line.TO+' TO';
  if(key==='DeFG%'&&line.DFGA!=null)return line.DFGA+' guarded';
  if((key==='3PAr'||key==='FTr')&&line.FGA!=null)return line.FGA+' FGA';
  if(key==='PER'||key==='USG%')return line.MIN?line.MIN+' min':'';
  if(key==='D2'||key==='D3')return line[key]||'';
  const base=key.slice(0,-1);
  if(['FG','2P','3P','FT','DFG'].includes(base)){
    const m=line[base+'M'],a=line[base+'A'];
    return [m,a].every(Number.isFinite)?m+'/'+a:'';
  }
  if(key==='eFG%'&&line.FGA!=null)return line.FGA+' FGA';
  if(key==='TS%'&&line.FGA!=null&&line.FTA!=null)return line.FGA+' FGA · '+line.FTA+' FTA';
  return '';
}
function rank(data,{stat,mode,team='all',game='all'}){
  const rows=[];
  for(const p of data.players){
    if(team!=='all'&&team!==p.team)continue;
    for(const g of mode==='game'?p.games:[null]){
      if(g&&game!=='all'&&game!==gameId(p,g))continue;
      const line=g||p[mode];
      rows.push({p,g,line,score:metric(line,stat),value:format(line,stat,mode),place:null,tied:false});
    }
  }
  const direction=lower.has(stat)?1:-1;
  rows.sort((a,b)=>(a.score==null)-(b.score==null)||direction*(a.score-b.score)||
    a.p.name.localeCompare(b.p.name)||a.p.id.localeCompare(b.p.id)||(b.g?.game||0)-(a.g?.game||0));
  rows.forEach((r,i)=>{
    if(r.score==null)return;
    const same=i && r.score===rows[i-1].score;
    r.place=same?rows[i-1].place:i+1;
    if(same)r.tied=rows[i-1].tied=true;
  });
  return rows;
}
window.standingsModel={groups,stats,rank,format,rate,grade,sample,gameId};
})();
