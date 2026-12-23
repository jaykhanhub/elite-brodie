// The root is the league home. Existing game and player fragments still open game one.
(() => {
'use strict';
const config=document.currentScript.dataset;
const homeRoute=()=>!location.hash||location.hash==='#home'||location.hash.startsWith('#club=');
const home=homeRoute();
let switchTeam=()=>{};
window.addEventListener('hashchange',()=>{
 if(homeRoute()!==home){location.reload();return}
 if(home)switchTeam();
});
if(!home){if(config.opener)document.title=config.opener;return}
const $=s=>document.querySelector(s);
const label=config.label||'Game Film';
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const link='advanced/index.html';
const strip=$('#leagueStrip');
const page=document.createElement('div');
page.id='leagueHome';
const arrow='<svg aria-hidden="true" viewBox="0 0 20 20"><path d="m7 4 6 6-6 6" stroke="currentColor" stroke-width="2.6" fill="none"/></svg>';
const play='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="M5 3v18l16-9Z"/></svg>';
const medal='<svg aria-hidden="true" viewBox="0 0 32 32"><path fill="currentColor" d="M6 2h20v3h5v4q0 8-9 10a11 11 0 0 1-4 3v3h5v2h3v3H6v-3h3v-2h5v-3a11 11 0 0 1-4-3Q1 17 1 9V5h5zm0 6H4q0 6 4 7Q6 11 6 8m20 0q0 3-2 7 4-1 4-7z"/><path fill="#181b26" d="m16 5 1.7 3.8 4 .3-3.1 2.9.9 4-3.5-2.1-3.5 2.1.9-4-3.1-2.9 4-.3Z"/></svg>';
page.innerHTML='<header class="homeBar"><div class="wrap"><h1><i></i>'+escape(label)+'</h1>'+
 '<nav aria-label="League"><a class="rankNav" href="leaders/index.html">Leaders</a><a href="compare/index.html">Compare</a><a href="'+link+'">Advanced</a>'+
 (config.kit?'<a class="homeKit" href="skill/index.html">Get the skill</a>':'')+'</nav></div></header>'+
 '<main><div class="wrap"><div id="clubTabs" role="group" aria-label="Choose a team"></div>'+
 '<p id="clubNotice" role="status" hidden></p><section id="clubFeature" aria-live="polite" aria-label="Latest game"><span class="loadingClub" role="status">Loading game reports…</span></section>'+
 '<section id="mvpPodium" aria-label="League MVP ladder">'+
 '<div class="homeTitle"><h2>'+medal+'MVP Ladder</h2><span id="weekLabel"></span><a class="podiumAll" href="'+link+'">Full ladder'+arrow+'</a></div>'+
 '<div id="podiumCards"></div></section></div>'+
 '<div id="clubDetail" class="wrap"><section><div class="homeTitle"><h2 id="scheduleTitle">Game log</h2><a class="seasonPage">Season stats'+arrow+'</a></div><div id="clubGames"></div></section>'+
 '<section><div class="homeTitle"><h2 id="rosterTitle">Roster</h2><span>Film · Per game</span></div><div id="clubRoster"></div></section></div></main>'+
 (config.kit?'<div class="wrap homeBottom"><a href="skill/index.html">Get the Game Film skill'+arrow+'</a></div>':'')+
 '<dialog id="homeCinema" aria-labelledby="reelTitle"><div><strong id="reelTitle"></strong><button type="button" aria-label="Close highlights">×</button></div>'+
 '<video controls playsinline preload="none"></video><a hidden>Open highlights</a></dialog>';
document.body.replaceChildren(page);
if(strip)$('#clubDetail').before(strip);
document.title=label+' | League home';
const dialog=$('#homeCinema'),movie=dialog.querySelector('video'),fallback=dialog.querySelector('a');
dialog.querySelector('button').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
function stopReel(){movie.pause();movie.removeAttribute('src');movie.load();fallback.hidden=true}
dialog.addEventListener('close',stopReel);
window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close()});
movie.onerror=()=>{if(dialog.open)fallback.hidden=false};
function showReel(url,title){
 $('#reelTitle').textContent=title;
 movie.src=url;fallback.href=url;fallback.hidden=true;
 dialog.showModal();movie.play().catch(()=>{if(dialog.open)fallback.hidden=false});
}
function art(p,id){
 const photo=p.photo?'<img class="podiumPhoto" alt="" src="'+escape(p.photo)+'">':'';
 return '<span class="homePortrait" aria-hidden="true">'+photo+uniform(p,'home'+id,escape)+'</span>';
}
page.addEventListener('error',e=>{if(e.target.matches?.('img.podiumPhoto'))e.target.remove()},true);
function movement(r,first){
 if(first)return ['Opening week','Start','start'];
 if(r.move===null)return ['New to the ladder','New','start'];
 if(!r.move)return ['Unchanged since last week','Even','same'];
 const n=Math.abs(r.move),up=r.move>0;
 return [(up?'Up ':'Down ')+n+' since last week',(up?'▲ ':'▼ ')+n,up?'up':'down'];
}
function podium(data){
 const weeks=window.Advanced.ladder(data.players);
 const current=weeks.at(-1);
 const rows=(current?.rows||[]).filter(r=>r.place!=null);
 const host=$('#podiumCards');
 if(data.missing.length||!rows.length){
   host.textContent=data.missing.length?'The full ladder needs all teams.':'MVP scores will appear after the first complete game report.';
   host.classList.add('podiumEmpty');return;
 }
 $('#weekLabel').textContent=current.label;
 host.innerHTML=rows.slice(0,3).map((r,i)=>{
   const {p,place,score}=r;
   const [description,move,kind]=movement(r,weeks.length===1);
   const rank=(r.tied?'T':'')+place;
   const url=link+'#'+new URLSearchParams({player:p.id});
   const full=p.name+', '+p.clubName+', '+(r.tied?'tied for ':'')+'rank '+place+', '+score.toFixed(1)+' MVP points. '+description+'. Open breakdown';
   return '<a class="podiumCard medal'+place+'" href="'+escape(url)+'" data-player="'+escape(p.id)+'" data-rank="'+place+'" data-score="'+score.toFixed(1)+'" aria-label="'+escape(full)+'">'+
    '<div class="podiumPlate"><span class="podiumCourt"></span>'+art(p,'rank'+i)+
    '<span class="podiumSeed">'+rank+'</span><div class="podiumInfo"><span class="podiumClub">'+escape(p.clubName)+' <b>#'+escape(p.jersey)+'</b></span>'+
    '<strong class="podiumName" title="'+escape(p.name)+'">'+escape(p.name)+'</strong>'+
    '<div class="podiumNumbers"><b>'+score.toFixed(1)+'</b><span class="podiumMove '+kind+'" aria-label="'+description+'" title="'+description+'">'+move+'</span></div></div></div></a>';
 }).join('');
 if(rows.length>3&&rows[3].place===rows[2].place){
   const tie=document.createElement('a');tie.href=link;tie.className='moreTies';
   tie.textContent=rows.slice(3).filter(r=>r.place===rows[2].place).length+' more tied at #'+rows[2].place;
   host.after(tie);
 }
}
const points=g=>g.result??g.pts;
const conceded=g=>g.resultAgainst??g.against;
const result=g=>points(g)>conceded(g)?'W':points(g)<conceded(g)?'L':'T';
const filmDiffers=g=>points(g)!==g.pts||conceded(g)!==g.against;
function record(games){
 const count=k=>games.filter(g=>result(g)===k).length;
 return [count('W'),count('L'),...(count('T')?[count('T')]:[])].join('–');
}
function gameURL(g){
 const url=new URL(g.link,location.href);
 if(new URL('./',url).href===new URL('./',g.base).href)url.hash='top';
 return url.href;
}
function renderHome(data){
 const clubs=Object.entries(data.clubs).map(([key,club],i)=>{
   const games=club.games.map(g=>({...g,base:club.base})).reverse();
   if(games.every(g=>g.date))games.sort((a,b)=>b.date.localeCompare(a.date));
   const people=data.players.filter(p=>p.team===key).sort((a,b)=>b.avg.PTS-a.avg.PTS||a.name.localeCompare(b.name));
   return {...club,key,people,games,tone:i%2,season:people[0]?.profile.split('#')[0]};
 }).filter(c=>c.games.length&&c.people.length);
 if(!clubs.length)throw Error('No reports');
 const newest=clubs.reduce((best,c)=>(c.games[0].date||'')>(best.games[0].date||'')?c:best);
 const tabs=$('#clubTabs');
 tabs.innerHTML=clubs.map(c=>'<button type="button" data-club="'+escape(c.key)+'" aria-controls="clubFeature clubDetail"><i></i><strong>'+escape(c.name)+'</strong><span>'+record(c.games)+'</span></button>').join('');
 if(data.missing.length){
   const n=$('#clubNotice');n.hidden=false;n.textContent='Unavailable teams · '+data.missing.join(', ');
   const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=()=>location.reload();n.append(retry);
 }
 const feature=$('#clubFeature');
 switchTeam=()=>{
   const key=new URLSearchParams(location.hash.slice(1)).get('club');
   const club=clubs.find(c=>c.key===key)||newest;
   const {games,people,name,season}=club,game=games[0],title=name+' vs '+game.opp;
   const poster=new URL(config.poster||'cover.jpg',game.link).href;
   const media=new URL('reel.mp4',game.link).href;
   page.dataset.tone=String(club.tone);
   document.title=label+' | '+name+' · League home';
   for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.club===club.key));
   const venue=Object.hasOwn(config,club.key)?config[club.key]:'';
   feature.innerHTML='<div class="gameArt"><img src="'+escape(poster)+'" fetchpriority="high" alt=""></div>'+
    '<div class="clubRecap"><div class="gameMeta"><b>'+(game.source==='film'?'Film final':filmDiffers(game)?'League final':'Final')+'</b><time>'+escape(game.day)+'</time>'+(venue?'<span>'+escape(venue)+'</span>':'')+'</div>'+
    '<h2><span>'+escape(name)+'</span><b>'+escape(points(game))+'</b></h2>'+
    '<div class="opponentLine"><span>'+escape(game.opp)+'</span><b>'+escape(conceded(game))+'</b></div>'+
    (filmDiffers(game)?'<div class="filmScope">Film count '+escape(game.pts)+'–'+escape(game.against)+'</div>':'')+
    '<div class="homeActions"><button class="playReel">'+play+'Highlights</button><a class="latestGame" href="'+escape(gameURL(game))+'">Game report'+arrow+'</a></div></div>';
   feature.querySelector('img').onerror=e=>e.target.remove();
   feature.querySelector('.playReel').onclick=()=>showReel(media,title);
   $('.seasonPage').href=season;
   $('#scheduleTitle').textContent=name+' games';
   $('#rosterTitle').textContent=name+' roster';
   $('#clubGames').innerHTML=games.map(g=>'<a href="'+escape(gameURL(g))+'"><time>'+escape(g.day)+'</time><span>'+escape(g.opp)+'</span><b class="mark'+result(g)+'">'+result(g)+'</b><strong>'+escape(points(g))+'–'+escape(conceded(g))+'</strong>'+arrow+'</a>').join('');
   $('#clubRoster').innerHTML='<div class="rosterKeys"><span>Player</span><span>PTS</span><span>REB</span><span>AST</span></div>'+people.map((p,i)=>
    '<a href="'+escape(p.profile)+'">'+art(p,'roster'+i)+'<span class="rosterWho">'+escape(p.name)+' <small>#'+escape(p.jersey)+'</small></span>'+
    ['PTS','REB','AST'].map(k=>'<b>'+(Number.isFinite(p.avg[k])?p.avg[k].toFixed(1):'–')+'</b>').join('')+arrow+'</a>').join('');
 };
 tabs.onclick=e=>{
   const next=e.target.closest('button[data-club]');
   if(!next||next.getAttribute('aria-pressed')==='true')return;
   location.hash='club='+encodeURIComponent(next.dataset.club);
 };
 switchTeam();
 podium(data);
}
document.addEventListener('DOMContentLoaded',()=>{
 Promise.resolve(window.leagueData).then(renderHome).catch(()=>{
   $('#clubFeature').innerHTML='<div class="loadingClub">Game reports unavailable. <button>Retry</button></div>';
   $('#clubFeature button').onclick=()=>location.reload();
   $('#podiumCards').textContent='The ladder needs the latest game reports.';
 });
});
})();
