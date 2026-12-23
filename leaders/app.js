(() => {
'use strict';
const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const {groups,stats,rank,rate,grade,sample,gameId}=window.standingsModel;
const file=location.protocol==='file:';
const kit=document.body.hasAttribute('data-kit');
const modes={avg:'Per game',total:'Totals',game:'Single games'};
const names={PTS:'Points',REB:'Rebounds',AST:'Assists',STL:'Steals',BLK:'Blocks', 'DFG%':'Guarded FG %'};
const scoreLabel=(spec,mode)=>window.Advanced?.info[spec.key]||mode==='avg'||grade(spec.key)||['D2','D3'].includes(spec.key)?spec.short:spec.key;
const media=$('#cinema'),video=$('#vid');
const count=(n,k)=>n+' '+k+(n===1?'':'s');
let data,teams,view,spec,rows,index=0,clips,clipIndex,timer;
const identity=r=>r.p.id+(r.g?'@'+r.g.match.id:'');
const shirt=r=>r.g?.jersey??r.p.jersey;
const context=r=>r.g?r.g.match.day+' vs '+r.g.match.opp:count(r.p.games.length,'game');
const org=r=>data.clubs[r.p.team].name;
const badges=['gold','silver','bronze'];
function badge(r){return badges[(r.place||0)-1]||'plain'}
function titleKey(){return spec.label+' · '+modes[view.mode]}
function statGroup(key){return Object.keys(groups).find(name=>groups[name].some(g=>g[0]===key))}
function compareHref(r,other){
 if(!other && data.players.length<2)return '';
 const href='../compare/'+(file||kit?'index.html':'')+'#'+r.p.id;
 if(!other)return href;
 const section=({Shooting:'shooting',Defense:'defense',Splits:'splits',Advanced:'advanced','Film grades':'grades'})[statGroup(view.stat)]||'box';
 const games=r.g?[r,other].map(x=>kit?x.g.match.id:x.g.game):[];
 return href+'/'+[other.p.id,view.mode,section,...games].join('/');
}
function href(){
 const params=new URLSearchParams({stat:view.stat,mode:view.mode});
 if(view.team!=='all')params.set('team',view.team);
 if(view.mode==='game'&&view.game!=='all')params.set('game',view.game);
 if(index>0 && rows[index])params.set('pick',identity(rows[index]));
 return '#'+params.toString();
}
function remember(){
 if(location.hash!==href()){
  try{history.replaceState(null,'',href())}catch{location.hash=href()}
 }
}
function initState(){
 const args=new URLSearchParams(location.hash.slice(1));
 const val=k=>args.get(k);
 view={mode:Object.hasOwn(modes,val('mode'))?val('mode'):'avg',team:teams.includes(val('team'))?val('team'):'all',
   stat:stats.some(s=>s.key===val('stat'))?val('stat'):'PTS',game:val('game')||'all'};
 $('#stat').value=view.stat;
 $('#team').value=view.team;
 render(val('pick'));
}
function options(){
 for(const [label,entries] of Object.entries(groups)){
  const group=document.createElement('optgroup');
  group.label=label;
  for(const [key,name] of entries)group.append(new Option(name,key));
  $('#stat').append(group);
 }
 $('#team').append(new Option(teams.length>1?'All teams':data.clubs[teams[0]].name,'all'));
 if(teams.length>1)for(const t of teams)$('#team').append(new Option(data.clubs[t].name,t));
 else $('#team').parentElement.hidden=true;
}
function setGames(){
 const list=$('#game');
 list.parentElement.hidden=view.mode!=='game';
 if(view.mode!=='game'){view.game='all';return}
 list.replaceChildren(new Option('All games','all'));
 for(const t of teams){
  if(view.team!=='all'&&view.team!==t)continue;
  const club=data.clubs[t];
  for(const m of club.games.slice().reverse())list.append(new Option(m.day+' · '+club.name+' vs '+m.opp,t+'/'+m.id));
 }
 list.value=view.game;
 if(list.selectedIndex<0)list.value=view.game='all';
 list.title=list.selectedOptions[0].textContent;
}
function portrait(p){
 return p.photo?'<img class="portrait" alt="" src="'+esc(p.photo)+'">':'';
}
document.addEventListener('error',e=>{if(e.target.matches?.('img.portrait'))e.target.remove()},true);
function listRow(r,i,maximum){
 const num=r.place==null?'–':(r.tied?'T':'')+r.place;
 const scale=maximum?Math.abs(r.score)/maximum:0;
 const sampleText=sample(r,view.stat);
 const side=teams.indexOf(r.p.team)%2?'away':'home';
 const detail=r.g?'<span>'+esc(r.g.match.day)+'</span><small>vs '+esc(r.g.match.opp)+'</small>':String(r.p.games.length);
 return '<button class="grid line '+badge(r)+' '+side+'" data-player="'+esc(r.p.id)+'" data-game="'+(r.g?.game??'')+'" data-index="'+i+'" data-rank="'+(r.place??'')+'" aria-pressed="'+(index===i)+'">'+
  '<span class="place">'+num+'</span><span class="person"><span class="avatar">'+portrait(r.p)+'<span class="digit">'+esc(shirt(r))+'</span></span><span class="playerText"><strong>'+esc(r.p.name)+'</strong><small>'+esc(org(r))+' · #'+esc(shirt(r))+'</small></span>'+
  (r.score!=null&&!spec.low&&r.score>=0?'<i class="track" aria-hidden="true"><i style="width:'+(100*scale)+'%"></i></i>':'')+'</span>'+
  '<span class="gamesPlayed">'+detail+'</span><span class="stat"><span class="amount">'+esc(r.value)+'</span>'+
  (sampleText?'<small>'+esc(sampleText)+'</small>':'')+'</span></button>';
}
function card(){
 const hero=$('#featured'),r=rows[index];
 if(!r){hero.textContent='No recorded performances.';return}
 const number=r.place==null?'–':(r.tied?'T':'')+r.place;
 const detail=sample(r,view.stat);
 const p=r.p;
 const heroText=org(r)+' · #'+shirt(r);
 const other=rows.find(x=>x.p.id!==p.id && x.place)||rows.find(x=>x.p.id!==p.id);
 const link=compareHref(r,other);
 const versus=other?' vs '+other.p.name+(other.p.name===p.name?' ('+org(other)+')':''):'';
 const hasFilm=(r.g?[r.g]:p.games).some(g=>g.film);
 const top=r.place===1, band=badge(r);
 const jersey=uniform({...p,clubName:org(r),jersey:String(shirt(r))},teams.indexOf(p.team)%2?'right':'left',esc);
 const long=p.name.length>10?' long':'';
 const heading=(r.tied?'Tied for ':'')+(r.place?'rank '+r.place:'Unranked');
 hero.className=band;
 hero.innerHTML='<div class="foil"><div class="insert">'+
  '<div class="art"><span class="rings"></span><div class="rays"></div><div class="suit">'+portrait(p)+jersey+'</div><span class="glint"></span></div>'+
  '<div class="ribbon" aria-label="'+esc(heading)+'">'+(top?icon('crown'):'')+'<strong>'+number+'</strong></div>'+
  '<div class="bio"><span class="teamtag">'+esc(heroText)+'</span>'+
   '<h2 class="starName'+long+'">'+esc(p.name)+'</h2>'+
   '<div class="headline"><b>'+esc(r.value)+'</b><span>'+esc(spec.label)+(view.mode==='avg'&&!rate(view.stat)&&!grade(view.stat)&&view.stat!=='GP'&&!['AST/TO','PER'].includes(view.stat)?'<small>per game</small>':'')+'</span></div>'+
   '<p>'+esc(context(r))+(detail?' · '+esc(detail):'')+'</p></div>'+
   '<div class="playerActions">'+(hasFilm?'<button id="watch">'+icon('play')+'Highlights</button>':'')+'<a href="'+esc(r.g?.profile||p.profile)+'">'+(r.g?'Game report':'Profile')+icon('arrow')+'</a></div>'+
   '</div></div><div class="deck">'+
   '<button id="prev" aria-label="Previous player" '+(index===0?'disabled':'')+'>'+icon('arrow')+'</button>'+
   (link?'<a href="'+esc(link)+'">'+icon('duel')+'<span>Compare'+esc(versus)+'</span></a>':'<span>'+esc(heading)+'</span>')+
   '<button id="next" aria-label="Next player" '+(index+1>=rows.length?'disabled':'')+'>'+icon('arrow')+'</button></div>';
 $('#summary').textContent=titleKey()+'. '+heading+', '+p.name+', '+heroText+', '+r.value+', '+context(r);
 document.title=spec.label+' · '+modes[view.mode]+' | League Leaders';
}
function choose(i,byButton){
 if(!rows[i])return;
 const active=$('#standings [aria-pressed=true]');
 if(active)active.setAttribute('aria-pressed','false');
 index=i;
 const selected=$('#standings [data-index="'+i+'"]');
 selected.setAttribute('aria-pressed','true');
 card();remember();
 const mobile=matchMedia('(max-width:760px)').matches;
 const behavior=matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';
 if(byButton){
  const key=$('#'+byButton).disabled?(byButton==='next'?'prev':'next'):byButton;
  $('#'+key).focus({preventScroll:true});
  if(!mobile)selected.scrollIntoView({block:'nearest',behavior});
 }else if(mobile&&$('#featured').getBoundingClientRect().top<0)$('#featured').scrollIntoView({behavior,block:'start'});
}
function render(pick){
 spec=stats.find(s=>s.key===view.stat);
 setGames();
 const extra=window.Advanced?.info[view.stat];
 $('#advancedFilter').setAttribute('aria-pressed',!!extra);
 $('#advancedFilter').textContent=extra?'Box score':'Advanced stats';
 $('#explainer').hidden=!extra;
 $('#explainer').textContent=extra?.help||'';
 const quick=extra?['GmSc','PER','USG%','AST/TO','TOV%','DeFG%']:Object.keys(names);
 if($('#shortcuts').dataset.section!==(extra?'advanced':'regular')){
   $('#shortcuts').dataset.section=extra?'advanced':'regular';
   $('#shortcuts').innerHTML=quick.map(key=>'<button data-key="'+key+'" aria-label="'+(extra?window.Advanced.info[key].label:names[key])+'">'+key+'</button>').join('');
 }
 for(const kind of ['mode','key'])for(const b of all('[data-'+kind+']'))b.setAttribute('aria-pressed',b.dataset[kind]===(kind==='mode'?view.mode:view.stat));
 rows=rank(data,view);
 index=Math.max(0,rows.findIndex(r=>identity(r)===pick));
 const max=Math.max(...rows.map(r=>Math.abs(r.score)),0);
 $('#metricName').textContent=spec.label;
 $('#direction').textContent=spec.low?'Lower wins':grade(view.stat)&&view.mode!=='game'?'Avg. grade':'';
 $('#sample').textContent=count(rows.length,view.mode==='game'?'performance':'player');
 $('#context').textContent=view.mode==='game'?'Game':view.stat==='GP'?'':'GP';
 $('#unit').textContent=scoreLabel(spec,view.mode);
 $('#standings').innerHTML=rows.map((r,i)=>listRow(r,i,max)).join('');
 if(view.stat==='GP' && view.mode!=='game')all('.gamesPlayed').forEach(el=>el.textContent='');
 $('#rankings').classList.toggle('single',view.mode==='game');
 card();
 if(pick===undefined)remember();
}
function play(i){
 clipIndex=i;
 const g=clips[i];
 $('#filmTitle').textContent=rows[index].p.name+' vs '+g.match.opp;
 $('#playlist').innerHTML=clips.map((item,j)=>'<button data-play="'+j+'" aria-pressed="'+(j===i)+'">'+esc(item.match.day+' · '+item.match.opp)+'</button>').join('');
 if(!media.open)media.showModal();
 $('#playlist [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
 video.src=g.film;video.play().catch(()=>{});
}
function watch(){
 const r=rows[index];
 clips=(r.g?[r.g]:r.p.games).filter(g=>g.film).slice().reverse();
 if(clips.length)play(0);
}
function notice(text){
 clearTimeout(timer);$('#toast').textContent=text;
 timer=setTimeout(()=>$('#toast').textContent='',2650);
}
async function share(){
 if(file&&kit)return notice('Open your hosted site to share rankings.');
 const url=new URL(file?'https://jaykhanhub.github.io/elite-brodie/leaders/':location.href);
 url.hash=href();
 try{
  if(navigator.share)await navigator.share({title:document.title,url:url.href});
  else{await navigator.clipboard.writeText(url.href);notice('Rankings link copied')}
 }catch(e){if(e.name!=='AbortError')prompt('Copy rankings link',url.href)}
}
function download(){
 const table=[['Rank','Player','Team','Jersey','View','Games played','Game date','Opponent',spec.label,'Sample']];
 for(const r of rows)table.push([r.place??'',r.p.name,org(r),shirt(r),modes[view.mode],r.g?1:r.p.games.length,r.g?.match.day??'',r.g?.match.opp??'',r.score==null?'':r.value,sample(r,view.stat)]);
 const csv=table.map(row=>row.map(v=>{
  const str=String(v);
  const guarded=/^\s*[=+@-]/.test(str)&&!/^[-+]\d+(?:\.\d+)?$/.test(str)?"'"+str:str;
  return '"'+guarded.replaceAll('"','""')+'"';
 }).join(',')).join('\r\n');
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
 a.download='Leaders - '+spec.label.replaceAll('/','-')+' - '+modes[view.mode]+'.csv';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
}
function start(d){
 data=d;teams=Object.keys(d.clubs);
 if(!data.players.length)throw Error('No players');
 options();
 if(data.missing.length){
  $('#notice').hidden=false;$('#notice').textContent='Rankings exclude unavailable teams · '+data.missing.join(', ');
 }
 initState();
 $('#loading').hidden=true;$('#loaded').hidden=false;$('#shareBtn').disabled=false;
 for(const key of ['stat','team','game'])$('#'+key).onchange=e=>{
  view[key]=e.target.value;
  if(key==='team')view.game='all';
  render();
 };
 $('#advancedFilter').onclick=()=>{
   $('#stat').value=view.stat=window.Advanced.info[view.stat]?'PTS':'GmSc';
   render();
 };
 $('#shareBtn').onclick=share;
 $('#csv').onclick=download;
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  const t=b.dataset;
  if(t.mode){view.mode=t.mode;render()}
  if(t.key){$('#stat').value=view.stat=t.key;render()}
  if(t.index!=null)choose(+t.index);
  if(t.play!=null)play(+t.play);
  if(b.id==='watch')watch();
  if(b.id==='prev'||b.id==='next')choose(index+(b.id==='prev'?-1:1),b.id);
 });
 $('#close').onclick=()=>media.close();
 media.onclick=e=>{if(e.target===media)media.close()};
 media.onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
 video.onended=()=>{if(clipIndex+1<clips.length)play(clipIndex+1)};
 window.addEventListener('hashchange',initState);
}
Promise.resolve(window.leagueData).then(start).catch(error=>{
 console.error(error);$('#loading').innerHTML='Standings unavailable. <button>Try again</button>';
 $('#loading button').onclick=()=>location.reload();
});
})();
