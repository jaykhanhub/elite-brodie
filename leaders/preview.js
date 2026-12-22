(() => {
 'use strict';
 const host=document.getElementById('leagueStrip');
 const base=host.querySelector('a').href;
 const container=host.querySelector('.miniLeaders');
 const label=(tag,text)=>{
   const span=document.createElement(tag);
   span.textContent=text;
   return span;
 };
 Promise.resolve(window.leagueData).then(data=>{
  if(data.missing.length||!data.players.length)return;
  const {rank,stats}=window.standingsModel;
  for(const stat of ['PTS','REB','AST','STL','BLK']){
   const best=rank(data,{mode:'avg',stat}).filter(r=>r.place===1);
   if(!best.length)continue;
   const {p,value}=best[0];
   const heading=stats.find(o=>o.key===stat);
   const tile=document.createElement('a');
   tile.href=base+'#stat='+stat+'&mode=avg';
   const winner=best.length>1?best.length+' tied':p.name;
   const team=best.length>1?'First place':p.clubName+' #'+p.jersey;
   tile.setAttribute('aria-label',heading.label+' per game, '+value+', '+winner+', '+team);
   tile.className=best.length>1?'shared':p.team===Object.keys(data.clubs)[0]?'primary':'secondary';
   const name=label('strong',winner);
   name.append(label('small',team));
   const metric=label('span',heading.short);
   metric.prepend(label('b',value));
   tile.append(metric,name);
   container.append(tile);
  }
  if(container.childElementCount)host.classList.add('populated');
 }).catch(()=>{ /* The full rankings link stays usable when the preview cannot load. */ });
})();
