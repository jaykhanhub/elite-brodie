(() => {
'use strict';
const $=selector=>document.querySelector(selector);
const {info,format,ladder}=window.Advanced;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const views={mvp:'MVP ladder',chart:'Usage vs. efficiency',highs:'Personal bests'};
const medals=['gold','silver','bronze'];
const tones=['#72ffad','#c7afff','#ffb478','#6bdfff','#f799cc'];
let players,weeks,teams,view,week,chosen;
const active=()=>weeks[week].rows;
const side=p=>teams.indexOf(p.team);
const tone=p=>tones[side(p)%tones.length];
const tag=p=>esc(p.clubName)+' · #'+p.jersey;
const portrait=p=>p.photo?'<img class="portrait" alt="" src="'+esc(p.photo)+'">':'';
const podium=row=>(row.tied?'T':'')+(row.place||'–');
const display=n=>Number.isFinite(n)?n.toFixed(1):'–';
const best=(p,k)=>p.games.filter(g=>Number.isFinite(g[k])).sort((a,b)=>b[k]-a[k]||b.game-a.game);
const leaderLink=(k,p)=>'../leaders/index.html#'+new URLSearchParams({stat:k,mode:'avg',pick:p.id});
document.addEventListener('error',e=>{if(e.target.matches?.('img.portrait'))e.target.remove()},true);
function card(){
 const p=chosen,r=active().find(row=>row.p===p),list=r.played;
 const el=$('#featured');
 const g=best(p,'GmSc')[0];
 const number=view==='chart'?format(p.avg,'USG%','avg'):view==='highs'?(g?display(g.GmSc):'–'):display(r.score);
 const label=view==='chart'?'Usage estimate':view==='highs'?'Best Game Score':'MVP score / 100';
 const title=view==='mvp'?'MVP rank '+podium(r):p.name;
 const roster=players.find(x=>x!==p);
 const duel=roster?'../compare/index.html#'+p.id+'/'+(active().find(row=>row.p!==p)?.p.id||roster.id)+'/avg/advanced':'';
 const badges=[['TS%',display(p.avg['TS%'])+(p.avg['TS%']==null?'':'%')],['GmSc',display(p.avg.GmSc)],['PER est.',display(p.avg.PER)]];
 el.className=medals[r.place-1]||'plain';
 el.innerHTML='<div class="foil"><div class="insert"><div class="art"><span class="rings"></span><div class="rays"></div>'+
   '<div class="suit">'+portrait(p)+uniform(p,side(p)?'right':'left',esc)+'</div><span class="glint"></span></div>'+
   (view==='mvp'?'<div class="ribbon" aria-label="'+esc(title)+'">MVP<strong>'+podium(r)+'</strong></div>':'')+
   '<div class="bio"><span class="teamtag">'+tag(p)+'</span><h2 class="starName'+(p.name.length>10?' long':'')+'">'+esc(p.name)+'</h2>'+
   '<div class="headline"><b>'+number+'</b><span>'+label+'<small>'+list.length+' game'+(list.length===1?'':'s')+'</small></span></div></div>'+
   '<div class="trio">'+badges.map(([key,val])=>'<span><b>'+val+'</b>'+key+'</span>').join('')+'</div>'+
   '<div class="playerActions"><a href="'+esc(p.profile)+'">Profile</a>'+(duel?'<a href="'+esc(duel)+'">Compare</a>':'')+'</div></div></div>';
 if(view==='mvp'){
   const breakdown=window.Advanced.breakdown(r,{hub:true});
   el.querySelector('.trio').replaceWith(breakdown);
   el.querySelector('.playerActions a').href=p.profile+'/advanced';
   el.querySelector('.playerActions a').textContent='Season profile';
 }
 $('#announce').textContent=p.name+', '+p.clubName+'. '+label+' '+number;
}
function revealMath(){
 if(view!=='mvp'||matchMedia('(max-width:760px)').matches)return;
 const card=$('#featured'),bio=card.querySelector('.bio'),grid=card.querySelector('.mvpGrid');
 const expanded=card.querySelector('.mvpMath:not([hidden]),.mvpFactor[open]');
 if(!expanded||!bio||!grid)return;
 const top=bio.getBoundingClientRect().top;
 if(top<0||expanded.getBoundingClientRect().bottom>innerHeight){
   const offset=expanded.getBoundingClientRect().bottom-top<innerHeight-16?top:grid.getBoundingClientRect().top;
   window.scrollBy({top:offset-12,behavior:'instant'});
 }
}
function move(row){
 if(row.place==null||week===0)return '·';
 const n=row.move;
 return n===null?'<span class="debut">New</span>':n===0?'–':'<span class="'+(n>0?'rise':'fall')+'" aria-label="'+(n>0?'Up':'Down')+' '+Math.abs(n)+'">'+(n>0?'▲':'▼')+' '+Math.abs(n)+'</span>';
}
function mvp(){
 const rows=active();

 return '<p class="caption">Choose a player to see their six scores and games played. The ladder covers all games through this '+(weeks[week].label.startsWith('Week')?'week':'round')+'.</p>'+
 '<div class="race labels"><span>Rank</span><span>Player</span><span>GP</span><span>Move</span><span>Score</span></div>'+
 rows.map(r=>{
   const p=r.p;
   return '<button class="race entry '+(medals[r.place-1]||'plain')+'" data-player="'+p.id+'" style="--accent:'+tone(p)+'" aria-pressed="'+(p===chosen)+'">'+
    '<strong>'+podium(r)+'</strong><span class="identity"><span class="avatar">'+portrait(p)+'<span class="digit">'+p.jersey+'</span></span>'+
    '<span>'+esc(p.name)+'<small>'+tag(p)+'</small></span>'+(r.score>0?'<i class="track"><i style="width:'+r.score+'%"></i></i>':'')+'</span>'+
    '<span>'+r.played.length+'</span><span>'+move(r)+'</span><b>'+display(r.score)+'</b></button>';
 }).join('')+'<div class="raceFoot"><p class="caption foot">Movement since the previous period. Equal scores share a rank. Missing categories stay unranked.</p><button id="saveScores">Save CSV</button></div>';
}
function download(){
 const table=[['Period','Rank','Player','Team','Games played','Team games',...window.Advanced.weights.map(([name,cap])=>name+' / '+cap),'Base','Availability factor','MVP / 100','Rank change']];
 for(const r of active())table.push([weeks[week].label,r.place,r.p.name,r.p.clubName,r.played.length,r.teamGames,...r.parts,r.base,r.factor,r.score,r.move]);
 const csv=table.map(row=>row.map(v=>{
   const text=String(v??'');
   const value=typeof v==='string'&&/^\s*[=+@-]/.test(text)?"'"+text:text;
   return '"'+value.replaceAll('"','""')+'"';
 }).join(',')).join('\r\n');
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
 link.download='MVP ladder - '+weeks[week].label+'.csv';
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),20000);
}
function chart(){
 const dots=players.filter(p=>[p.avg['USG%'],p.avg['TS%']].every(Number.isFinite));
 if(!dots.length)return '<p class="caption">This chart needs minutes and shooting attempts in the game logs.</p>';
 const x=p=>p.avg['USG%'],y=p=>p.avg['TS%'];
 const xMax=Math.max(40,Math.ceil((Math.max(...dots.map(x))+2)/10)*10);
 const yMax=Math.max(60,Math.ceil((Math.max(...dots.map(y))+2)/20)*20);
 const pct=n=>Math.round(n*10)/10+'%';
 const axes=Array.from({length:5},(_,i)=>'<span class="xt" style="left:'+25*i+'%">'+pct(xMax*i/4)+'</span><span class="yt" style="bottom:'+25*i+'%">'+pct(yMax*i/4)+'</span>').join('');
 const caption=dots.includes(chosen)?'<b>'+esc(chosen.name)+'</b><span>'+display(x(chosen))+'% usage</span><span>'+display(y(chosen))+'% TS</span>':'<b>'+esc(chosen.name)+'</b> Needs minutes and shot data';
 const legend=teams.map(t=>players.find(p=>p.team===t)).filter(Boolean).map(p=>'<span style="--tone:'+tone(p)+'">'+esc(p.clubName)+'</span>').join('');
 return '<p class="caption">Right means more plays finished. Higher means better true shooting. Pick a dot or choose a player above.</p>'+
 '<div class="plot"><div class="axisY">True shooting</div><div class="gridPlot">'+axes+
 dots.map(p=>'<button class="dot" aria-pressed="'+(p===chosen)+'" aria-label="'+esc(p.name+' '+p.clubName+', '+x(p)+'% usage, '+y(p)+'% true shooting')+'" data-player="'+p.id+'" style="--tone:'+tone(p)+';left:'+100*x(p)/xMax+'%;bottom:'+100*y(p)/yMax+'%"></button>').join('')+
 '</div><div class="axisX">Estimated usage</div></div><div class="legend">'+legend+'</div><div class="reading">'+caption+'</div>'+
 '<p class="caption foot">True shooting includes twos, threes and free throws. Usage uses estimated minutes. '+dots.length+' of '+players.length+' players have both measures.</p>';
}
function highs(){
 const p=chosen;
 const records={GmSc:'Game Score',PTS:'Points',REB:'Rebounds',AST:'Assists',STL:'Steals',BLK:'Blocks','3PM':'Threes made',STOCKS:'Steals + blocks',ORB:'Offensive boards',DRB:'Defensive boards',PITP:'Points in paint','+/-':'Plus/minus est.'};
 return '<p class="caption">Single-game highs across all recorded appearances for '+esc(p.name)+' with '+esc(p.clubName)+'. Tap a date for the film.</p><div class="records">'+
 Object.entries(records).map(([k,label])=>{
   const sorted=best(p,k),g=sorted[0],winners=g?sorted.filter(r=>r[k]===g[k]):[];
   const val=!g?'–':k==='GmSc'?display(g[k]):(k==='+/-'&&g[k]>0?'+':'')+g[k];
   return '<article><h3>'+label+'</h3><strong>'+val+'</strong><div>'+winners.map(v=>'<a href="'+esc(v.profile)+'">'+esc(v.match.day+' vs '+v.match.opp)+'</a>').join('')+'</div></article>';
 }).join('')+'</div>';
}
function render(scroll=false){
 const select=$('#select');
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
 $('#panelTitle').textContent=views[view];
 const options=view==='mvp'?weeks.map((w,i)=>new Option(w.label,i)).reverse():players.map(p=>new Option(p.name+' · '+p.clubName,p.id));
 select.replaceChildren(...options);
 select.setAttribute('aria-label',view==='mvp'?'Standings through':'Choose player');
 select.value=view==='mvp'?week:chosen.id;
 card();
 $('#content').innerHTML=({mvp,chart,highs})[view]();
 $('#terms').innerHTML=Object.entries(info).map(([k,meta])=>'<a href="'+esc(leaderLink(k,chosen))+'"><strong>'+meta.label+'<span aria-hidden="true">›</span></strong>'+meta.help+'</a>').join('');
 const params=new URLSearchParams({view,player:chosen.id});
 if(week!==weeks.length-1)params.set('through',weeks[week].label);
 try{history.replaceState(null,'','#'+params)}catch{}
 if(scroll&&matchMedia('(max-width:760px)').matches)$('#featured').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}
function init(){
 const params=new URLSearchParams(location.hash.slice(1));
 const page=params.get('view');
 view=Object.hasOwn(views,page)?page:'mvp';
 const w=weeks.findIndex(w=>w.label===params.get('through'));
 week=view==='mvp'&&w>=0?w:weeks.length-1;
 chosen=(active().find(r=>r.p.id===params.get('player'))||active()[0]).p;
 render();
}
Promise.resolve(window.leagueData).then(data=>{
 players=data.players;
 teams=Object.keys(data.clubs);
 weeks=ladder(players);
 if(data.missing.length){$('#notice').hidden=false;$('#notice').textContent='Unavailable rosters excluded · '+data.missing.join(', ')}
 init();
 $('#loaded').hidden=false;$('#loading').hidden=true;
 $('#select').onchange=e=>{
   if(view==='mvp'){week=Number(e.target.value);if(!active().some(row=>row.p===chosen))chosen=active()[0].p}
   else chosen=players.find(p=>p.id===e.target.value);
   render();
 };
 $('#featured').addEventListener('toggle',e=>{
   if(e.target.matches('.mvpFactor[open]'))revealMath();
 },true);
 document.addEventListener('click',e=>{
   let b=e.target.closest('button');
   if(b?.classList.contains('dot')&&e.detail>0){
     // Overlapping touch targets always resolve to the closest actual point.
     const distance=node=>{
       const box=node.getBoundingClientRect();
       return Math.hypot(e.clientX-box.x-box.width/2,e.clientY-box.y-box.height/2);
     };
     b=[...document.querySelectorAll('.dot')].sort((a,c)=>distance(a)-distance(c))[0];
   }
   if(!b)return;
   if(b.classList.contains('mvpTile'))revealMath();
   if(b.id==='saveScores')download();
   if(b.dataset.view){view=b.dataset.view;week=weeks.length-1;render()}
   if(b.dataset.player){
     chosen=players.find(p=>p.id===b.dataset.player);
     const selected=$('#featured .mvpTile[aria-pressed="true"]')?.dataset.part;
     const expanded=$('#featured .mvpFactor')?.open;
     render(view==='mvp');
     if(selected!=null)$('#featured .mvpTile[data-part="'+selected+'"]')?.click();
     if(expanded&&$('#featured .mvpFactor'))$('#featured .mvpFactor').open=true;
     revealMath();
     $('#content [aria-pressed=true]')?.focus({preventScroll:true});
   }
 });
 window.addEventListener('hashchange',init);
}).catch(error=>{
 console.error(error);
 $('#loading').innerHTML='Stats unavailable. <button>Try again</button>';
 $('#loading button').onclick=()=>location.reload();
});
})();
