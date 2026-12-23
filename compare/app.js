(() => {
'use strict';
const $ = selector=>document.querySelector(selector);
const all = selector=>Array.from(document.querySelectorAll(selector));
const icon = id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const modeLabels = {avg:'Per game',total:'Totals',game:'By game'};
const sections={
  box:[
    ['PTS','Points'],['REB','Rebounds'],['AST','Assists'],['STL','Steals'],['BLK','Blocks'],
    ['TO','Turnovers',-1],['PF','Personal fouls',-1],['+/-','Plus/minus'],['MIN','Minutes',0],['GP','Games played',0]
  ],
  shooting:[
    ['FG%','Field goal %'],['3P%','Three-point %'],['FT%','Free throw %'],['2P%','Two-point %'],
    ['eFG%','Effective FG %'],['TS%','True shooting %'],
    ['FGM','Field goals made'],['FGA','Field goal attempts',0],['2PM','Twos made'],['2PA','Twos attempted',0],
    ['3PM','Threes made'],['3PA','Threes attempted',0],['FTM','Free throws made'],['FTA','Free throw attempts',0]
  ],
  defense:[
    ['DFG%','Guarded FG %',-1],['DFGM','Makes allowed',0],['DFGA','Shots guarded',0],
    ['MISS','Guarded misses'],['D2','Guarded twos',-1],['D3','Guarded threes',-1],
    ['DRB','Def. rebounds'],['STL','Steals'],['BLK','Blocks'],['PF','Personal fouls',-1]
  ],
  splits:[['H1','First half pts'],['H2','Second half pts'],['PITP','Points in paint'],['ORB','Off. rebounds'],['DRB','Def. rebounds'],['REB','Rebounds'],['+/-','Plus/minus']],
  grades:[['DScore','Defense /100'],['Position','Positioning /40'],['Contest','Contests /25'],['Stops','Stops /20'],['Result','Shot results /15']]
};
const advanced=window.Advanced;
if(advanced)sections.advanced=Object.entries(advanced.info).map(([key,meta])=>[key,meta.label,meta.neutral?0:meta.low?-1:1]);
else $('[data-view="advanced"]').hidden=true;
const visual=['left','right'];
const names=Object.keys(clubs);
const roles={'../':[0,12],'../ballerz/':[12,23],'../unc-squad/':[2],'../morts/':[2]};
const teamName=p=>clubs[p.team].name;
const nameTag=p=>teamName(p)+' #'+p.jersey;
const file=location.protocol==='file:';
const page=dir=>dir+(file?'index.html':'');
const profile=p=>page('../'+clubs[p.team].folder+'/')+'#'+p.name.toLowerCase();
const gameLink=(p,g)=>page(g.match.link)+'#'+p.name.toLowerCase();
const count=n=>n+' game'+(n===1?'':'s');
const time=v=>typeof v==='number'?v:v.split(':').reduce((n,m)=>60*n+Number(m),0)/60;
const picker=$('#picker'),cinema=$('#cinema'),video=$('#video');
let players, pair, dates, mode, view, editing, playlist, current, noticeTimer;

// Existing game reports assign the same global. Ordered scripts capture each report
// before the next one executes. This also supports opening the offline archive.
function readGame(club,match,index){
  return new Promise((resolve,reject)=>{
    match.link=match.link.replace(/index[.]html$/, '');
    const script=document.createElement('script');
    script.async=false;
    script.src=match.link+'data.js?v=advanced';
    script.onload=()=>{
      if (!window.ELITE?.people) return reject(Error('No game data'));
      club.games[index]=window.ELITE;
      window.ELITE=null;
      resolve();
    };
    script.onerror=()=>reject(Error('Game data unavailable'));
    document.head.append(script);
  });
}
function selectedGames(i){
  return mode==='game' ? pair[i].games.filter(g=>g.game===dates[i]) : pair[i].games;
}
function selectedStats(i){
  const games=selectedGames(i);
  const line=mode==='game'?games[0]:pair[i][mode];
  const total=mode==='game'?line:pair[i].total;
  const data={...line};
  // Marks remain on the same scale, even for season totals.
  ['Position','Contest','Stops','Result','DScore'].forEach((k,j)=>{
    data[k]=games.some(g=>!Number.isFinite(g.mark?.[j]))?null:Math.round(games.reduce((sum,g)=>sum+Math.round(g.mark[j]*10),0)/games.length)/10;
  });
  for(const k of ['FG','2P','3P','FT','DFG']) data[k]=[total[k+'M'],total[k+'A']].every(Number.isFinite)?total[k+'M']+'/'+total[k+'A']:null;
  if(total.TO===0 && Number.isFinite(total.AST))data.noTurnovers=total.AST+' AST / 0 TO';
  return data;
}
function format(k,v){
  if (v==null || v==='0/0') return '–';
  if(typeof v==='string') return v;
  if(k.endsWith('%')) return v.toFixed(1)+'%';
  if(sections.grades.some(row=>row[0]===k))return String(v);
  return (k==='+/-'&&v>0?'+':'')+(mode==='avg' && k!=='GP'?v.toFixed(1):v);
}
function measure(k,value){
  if(value==null)return null;
  if(k==='MIN') return time(value);
  if(k==='D2'||k==='D3'){
    const [made,attempts]=value.split('/').map(Number);
    return attempts?100*made/attempts:null;
  }
  return value;
}
function result([key,label,rank=1],both){
  const values=both.map(s=>measure(key,s[key]));
  const valid=values.every(Number.isFinite);
  const edge=valid && rank ? Math.sign(values[0]-values[1])*rank : null;
  const winner=edge===null?'none':edge===0?'tie':edge>0?'left':'right';
  return {key,label,values,valid,winner,lower:rank<0};
}
function scoreboard(rows){
  const wins=visual.map(side=>rows.filter(r=>r.winner===side).length);
  const ties=rows.filter(r=>r.winner==='tie').length;
  const played=wins[0]+wins[1]+ties>0;
  const leader=wins[0]>wins[1]?0:wins[1]>wins[0]?1:-1;
  const board=$('#mini');
  board.dataset.winner=visual[leader]||(played?'tie':'none');
  const label=leader>=0?'Stats won':played?'Tied':'No matchup';
  const tieText=ties?ties+(ties===1?' tie':' ties'):'';
  const middle='<div class="summary"><strong>'+label+'</strong>'+(tieText?'<span>'+tieText+'</span>':'')+'</div>';
  const sides=pair.map((p,i)=>{
    const tag=nameTag(p);
    return '<button data-side="'+i+'" class="'+visual[i]+(leader===i?' leading':'')+'" aria-haspopup="dialog" aria-label="Change '+escapeHtml(p.name+' '+tag)+', '+wins[i]+' stats won">'+
      '<span class="who"><b>'+escapeHtml(p.name)+'</b><small>'+escapeHtml(tag)+'</small></span>'+
      '<span class="tally">'+(leader===i?icon('cup'):'')+'<b class="wins">'+(played?wins[i]:'–')+'</b></span></button>';
  });
  board.innerHTML=sides[0]+middle+sides[1];
  return !played?'No comparable stats.':(leader===-1?'Tied':pair[leader].name+' of '+teamName(pair[leader])+' leads')+' '+Math.max(...wins)+' to '+Math.min(...wins)+'. '+tieText;
}
function row({key,label,values,valid,winner,lower},both){
  const scale=Math.max(...values.map(v=>Math.abs(v)),.001);
  const basis=key.endsWith('%')?key.slice(0,-1):'';
  const portions=both.map((s,i)=>{
    const ratio=key==='AST/TO'?s.noTurnovers:s[basis];
    const best=winner===visual[i];
    const w=values[i]==null||!valid?0:100*Math.abs(values[i])/scale;
    const shown=advanced?.info[key]?advanced.format(s,key,mode):format(key,s[key]);
    const amount='<b>'+escapeHtml(shown)+'</b>'+(best?'<span class="check">'+icon('tick')+'</span>':'');
    const sub=ratio?'<small>'+escapeHtml(ratio)+'</small>':'';
    const bar='<span class="rail" aria-hidden="true"><i style="width:'+w+'%"></i></span>';
    return '<td class="'+visual[i]+(best?' better':'')+'"><div class="cell">'+
      '<span class="reading">'+(best?'<i class="sr">Wins, </i>':'')+'<span class="value">'+amount+'</span>'+sub+'</span>'+bar+'</div></td>';
  });
  const note=advanced?.info[key]?.neutral?'<small class="tie lower">Role stat</small>':winner==='tie'?'<small class="tie">Tie</small>':lower&&valid?'<small class="tie lower">Lower wins</small>':'';
  return '<tr data-key="'+key+'" data-winner="'+winner+'" class="'+(values.some(n=>n<0)?'signed':'')+'">'+portions[0]+'<th scope="row">'+escapeHtml(label)+note+'</th>'+portions[1]+'</tr>';
}
function gradeCards(i){
  const p=pair[i];
  const games=clubs[p.team].season.games;
  const played=selectedGames(i);
  const dates=mode==='game' ? [played[0].match] : games.slice().reverse();
  return '<div class="gradesList '+visual[i]+'">'+dates.map(date=>{
    const g=played.find(r=>r.match===date);
    if(!g)return '<div class="grade out"><span>'+date.day+'</span><strong>'+date.opp+'</strong><p>Did not play</p></div>';
    const bench=roles[g.match.link];
    const role=bench?(bench.includes(Number(p.jersey))?'Bench':'Starter'):'';
    return '<a class="grade" href="'+gameLink(p,g)+'"><span>'+g.match.day+' <em>'+role+'</em></span><strong>'+g.match.opp+'</strong><div>'+
      ['Offense','Defense','Rebounds'].map((k,j)=>'<span><b>'+g.grades[j]+'</b>'+k+'</span>').join('')+'</div></a>';
  }).join('')+'</div>';
}
// Fixed axes let a player keep the same shape when the other side changes.
function strengths(both){
  const axes=[['PTS','Points'],['3PM','Threes'],['AST','Assists'],['REB','Rebounds'],['BLK','Blocks'],['STL','Steals']];
  const pool=mode==='game'?players.flatMap(p=>p.games):players.map(p=>p[mode]);
  const best=axes.map(([key])=>Math.max(0,...pool.map(s=>s[key]).filter(Number.isFinite)));
  const center=[180,137];
  const at=(j,scale)=>{
    const angle=j*Math.PI/3;
    return [center[0]+94*scale*Math.sin(angle),center[1]-94*scale*Math.cos(angle)].map(v=>v.toFixed(2));
  };
  const grid=[.25,.5,.75,1].map(scale=>'<polygon points="'+axes.map((_,j)=>at(j,scale)).join(' ')+'"/>').join('')+
    axes.map((_,j)=>'<path d="M'+center+'L'+at(j,1)+'"/>').join('');
  const areas=both.map((line,i)=>{
    const pts=axes.map(([key],j)=>Number.isFinite(line[key])?at(j,best[j]?line[key]/best[j]:0):null);
    const boundary=pts.every(Boolean)?'<polygon points="'+pts.join(' ')+'"/>':'';
    return '<g class="shape '+visual[i]+'">'+boundary+pts.map(pt=>!pt?'':i?
      '<rect x="'+(pt[0]-3)+'" y="'+(pt[1]-3)+'" width="6" height="6"/>':
      '<circle cx="'+pt[0]+'" cy="'+pt[1]+'" r="4.5"/>').join('')+'</g>';
  }).join('');
  const positions=[[180,16],[316,85],[316,180],[180,251],[44,180],[44,85]];
  const value=(s,k)=>Number.isFinite(s[k])?format(k,s[k]):'–';
  const chartLabels=axes.map(([key,label],j)=>{
    const [x,y]=positions[j];
    return '<text x="'+x+'" y="'+y+'">'+label.toUpperCase()+'</text><text x="'+x+'" y="'+(y+17)+'">'+
      '<tspan class="left">'+value(both[0],key)+'</tspan> / <tspan class="right">'+value(both[1],key)+'</tspan></text>';
  }).join('');
  const description=pair.map((p,i)=>p.name+' '+nameTag(p)+', '+axes.map(([k,label])=>label+' '+value(both[i],k)).join(', ')).join('. ');
  const legend=pair.map((p,i)=>'<a class="'+visual[i]+'" href="'+'../advanced/'+(file?'index.html':'')+'#player='+encodeURIComponent(p.id)+'">'+
    '<span>'+escapeHtml(p.name)+'</span><small>'+escapeHtml(nameTag(p))+'</small><span class="sr">Advanced profile</span></a>').join('');
  const scope=mode==='game'?'single game':mode==='total'?'season total':'per-game average';
  return '<section class="radar" aria-label="Player strengths"><div class="radarKey"><h2>Player strengths</h2>'+
    '<div class="legend">'+legend+'</div><p>Each outer point marks the best '+scope+' across all players.</p></div>'+
    '<svg viewBox="0 0 360 274" role="img" aria-label="'+escapeHtml(description)+'"><g class="web">'+grid+'</g>'+areas+chartLabels+'</svg></section>';
}
function advancedGuide(){
  const terms=sections.advanced.map(([key,label])=>'<dt>'+escapeHtml(label)+'</dt><dd>'+escapeHtml(advanced.info[key].help)+'</dd>').join('');
  return '<details class="guide"><summary>Stat guide</summary><dl>'+terms+'</dl></details>'+
    '<p class="advancedNote">PER and usage are estimates. Role stats don’t count as wins.'+
    (mode==='total'?' Game Scores are added together.':'')+'</p>';
}
function renderTable(){
  const both=[selectedStats(0),selectedStats(1)];
  const rows=sections[view].map(def=>result(def,both));
  const tally=scoreboard(rows);
  const title=modeLabels[mode]+' · '+$('.filters [aria-pressed=true]').textContent;
  const gradeNote=view==='grades'?'<div class="grades">'+gradeCards(0)+gradeCards(1)+'</div><p class="note">'+
    (mode==='game'?'Defensive marks for the selected games.':'Defensive marks averaged across appearances.')+' Tap a grade card for the full report.</p>':'';
  const head='<thead class="sr"><tr><th scope="col">'+pair[0].name+' '+nameTag(pair[0])+'</th><th scope="col">Statistic</th><th scope="col">'+pair[1].name+' '+nameTag(pair[1])+'</th></tr></thead>';
  const intro=view==='advanced'?strengths(both)+advancedGuide():'';
  $('#numbers').innerHTML=intro+'<table aria-label="'+title+'">'+head+'<tbody>'+rows.map(r=>row(r,both)).join('')+'</tbody></table>'+gradeNote;
  $('#status').textContent=pair.map(p=>p.name+', '+teamName(p)).join(' versus ')+'. '+title+'. '+tally;
}
function portrait(p){
  return p.photo?'<img class="official" alt="" src="'+escapeHtml('../'+p.photo)+'">':'';
}
document.addEventListener('error',e=>{if(e.target.matches?.('img.official'))e.target.remove()},true);
function renderSide(i){
  const p=pair[i], name=p.name, side=visual[i];
  const tag='<span class="tag">'+teamName(p)+' <em>#'+p.jersey+'</em></span>';
  const change='<span class="playerName">'+name+icon('down')+'</span>';
  const date=mode==='game'?selectedGames(i)[0].match.day:count(p.games.length);
  $('#'+side).innerHTML='<button class="selectPlayer" data-side="'+i+'" aria-haspopup="dialog" aria-label="Change '+side+' player, '+name+' '+nameTag(p)+'">'+
    '<span class="image">'+portrait(p)+uniform(p,side)+'</span><span class="identity">'+tag+change+'</span></button>'+
    '<div class="under"><button class="watch" data-film="'+i+'" aria-label="Watch '+name+' '+nameTag(p)+' highlights">'+icon('play')+'Film</button><span>'+date+'</span></div>';
}
function renderDates(){
  const datesEl=$('#datePickers');
  datesEl.hidden=mode!=='game';
  datesEl.innerHTML=mode!=='game'?'':pair.map((p,i)=>{
    const list=p.games.slice().reverse();
    return '<label class="'+visual[i]+'"><select data-date="'+i+'" aria-label="'+p.name+' '+nameTag(p)+' game" '+(list.length===1?'disabled':'')+'>'+
      list.map(g=>'<option value="'+g.game+'" '+(g.game===dates[i]?'selected':'')+'>'+g.match.day+' · '+g.match.opp+'</option>').join('')+
      '</select><span>'+selectedGames(i)[0].match.opp+'</span>'+(list.length===1?'':icon('down'))+'</label>';
  }).join('');
}
function urlHash(){
  return '#'+[pair[0].id,pair[1].id,mode,view,...(mode==='game'?dates:[])].join('/');
}
function render(update=true){
  document.title=pair.map(p=>p.name+' ('+teamName(p)+')').join(' vs ')+' | Head to head';
  for(const i of [0,1]) renderSide(i);
  renderDates();
  $('#reports').innerHTML=pair.map((p,i)=>'<div class="'+visual[i]+'"><a href="'+profile(p)+'">'+p.name+'<small>'+nameTag(p)+'</small></a>'+
    '<a href="'+profile(p)+'/nba">NBA comps</a></div>').join('');
  all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
  renderTable();
  if(update && location.hash!==urlHash()){
    try{history.replaceState(null,'',urlHash())}catch{location.hash=urlHash()}
  }
}
function fromURL(){
  const [a,b,scope,category,...game]=location.hash.slice(1).split('/');
  const get=id=>players.find(p=>p.id===id);
  const first=get(a)||players[0];
  const second=get(b);
  pair=[first,second && second!==first?second:players.find(p=>p.team!==first.team)];
  dates=pair.map((p,i)=>p.games.find(g=>String(g.game)===game[i])?.game??p.games.at(-1).game);
  mode=Object.hasOwn(modeLabels,scope)?scope:'avg';
  view=Object.hasOwn(sections,category)?category:'box';
  render(false);
}
function pick(i){
  editing=i;
  $('#rosters').innerHTML=names.map(key=>{
    const roster=players.filter(p=>p.team===key);
    return '<section><h3>'+clubs[key].name+'</h3>'+roster.map(p=>{
      const chosen=pair.indexOf(p);
      return '<button aria-label="'+p.name+' '+nameTag(p)+(chosen>=0&&chosen!==i?', swap sides':'')+'" data-player="'+p.id+'" class="'+(visual[chosen]||'')+'" aria-pressed="'+(i===chosen)+'"><span>'+p.jersey+'</span>'+p.name+
        (i===chosen?'<b aria-label="Selected">✓</b>':chosen>=0?icon('swap')+'<i class="sr">Swap sides</i>':'')+'</button>';
    }).join('')+'</section>';
  }).join('');
  picker.className=visual[i];
  picker.showModal();
  $('#rosters [aria-pressed=true]').focus({preventScroll:true});
}
function swap(){
  pair.reverse();
  dates.reverse();
  render();
}
function choose(p){
  picker.close();
  if(pair[1-editing]===p) swap();
  else if(pair[editing]!==p){
    pair[editing]=p;
    dates[editing]=p.games.at(-1).game;
    render();
  }
  $(($('#pinned').classList.contains('stuck')?'#mini ':'')+'[data-side="'+editing+'"]').focus({preventScroll:true});
}
function play(index){
  current=index;
  const {person,game}=playlist[index];
  $('#filmName').textContent=person.name+' vs '+game.match.opp;
  $('#playlist').innerHTML=playlist.map(({person:p,game:g},i)=>
    '<button data-clip="'+i+'" class="'+visual[pair.indexOf(p)]+'" aria-pressed="'+(index===i)+'">'+p.name+' <small>'+teamName(p)+' · '+g.match.day+'</small></button>').join('');
  if(!cinema.open)cinema.showModal();
  else if(document.activeElement===document.body || document.activeElement===cinema)
    $('#playlist [aria-pressed=true]').focus({preventScroll:true});
  video.src=game.film;
  video.play().catch(()=>{ /* Manual playback stays available if autoplay is blocked. */ });
}
function watch(i){
  playlist=pair.flatMap((person,j)=>selectedGames(j).slice().reverse().map(game=>({person,game})));
  play(playlist.findIndex(item=>item.person===pair[i]));
}
video.onended=()=>{if(current+1<playlist.length)play(current+1)};
cinema.onclose=()=>{video.pause();video.removeAttribute('src');video.load()};
for(const d of [picker,cinema])d.onclick=e=>{if(e.target===d || e.target.closest('[data-close]'))d.close()};
function notify(message){
  clearTimeout(noticeTimer);
  $('#notice').textContent=message;
  noticeTimer=setTimeout(()=>$('#notice').textContent='',2400);
}
async function share(){
  const url=new URL(location.href);
  url.hash=urlHash();
  if(file)url.href='https://jaykhanhub.github.io/elite-brodie/compare/'+urlHash();
  try{
    if(navigator.share) await navigator.share({title:document.title,url:url.href});
    else { await navigator.clipboard.writeText(url.href);notify('Matchup link copied'); }
  }catch(e){if(e.name!=='AbortError')prompt('Copy matchup link',url.href)}
}
function download(){
  const data=pair.map((_,i)=>selectedStats(i));
  const csv=[['Metric',...pair.map(p=>p.name+' '+nameTag(p))],['View',modeLabels[mode],modeLabels[mode]]];
  const seen=new Set();
  for(const group of Object.values(sections)) for(const [k,label] of group){
    if(seen.has(k)) continue;
    seen.add(k);
    const title=advanced?.info[k]?.percent && !label.includes('%')?label+' (%)':label;
    csv.push([title,...data.map(line=>line[k]??'')]);
    if(k.endsWith('%')&&data.some(s=>s[k.slice(0,-1)]!=null))csv.push([k.slice(0,-1)+' makes / attempts',...data.map(s=>s[k.slice(0,-1)]??'')]);
  }
  const games=pair.map((_,i)=>selectedGames(i).slice().reverse());
  for(let j=0;j<Math.max(...games.map(list=>list.length));j++){
    csv.push(['Game',...games.map(list=>list[j]?list[j].match.day+' vs '+list[j].match.opp:'')]);
    csv.push(['Role',...games.map((list,i)=>{
      const bench=roles[list[j]?.match.link];
      return bench?(bench.includes(Number(pair[i].jersey))?'Bench':'Starter'):'';
    })]);
    ['Offense','Defense','Rebounding'].forEach((label,k)=>csv.push([label+' grade',...games.map(list=>list[j]?.grades[k]??'')]));
    ['Positioning /40','Contests /25','Stops /20','Shot results /15','Defense /100'].forEach((k,m)=>
      csv.push(['Game '+k,...games.map(list=>list[j]?.mark[m]??'')]));
  }
  const text=csv.map(line=>line.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');
  a.download=pair.map(p=>p.id).join('-vs-')+'-'+mode+'.csv';
  a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),20000);
}
function init(){
  players=window.makeComparison(clubs);
  fromURL();
  $('#load').hidden=true;
  $('#match').hidden=false;
  $('#shareBtn').disabled=false;
  $('#shareBtn').onclick=share;
  $('#export').onclick=download;
  $('#exchange').onclick=swap;
  $('#datePickers').onchange=e=>{
    const index=e.target.dataset.date;
    dates[index]=Number(e.target.value);
    render();
    $('[data-date="'+index+'"]').focus({preventScroll:true});
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const data=b.dataset;
    if(data.side!=null)pick(Number(data.side));
    if(data.player)choose(players.find(p=>p.id===data.player));
    if(data.mode){mode=data.mode;render()}
    if(data.view){
      const pinned=$('#pinned');
      const scrolled=pinned.getBoundingClientRect().top<=1;
      view=data.view;
      render();
      if(scrolled)window.scrollBy(0,$('#numbers').getBoundingClientRect().top-pinned.offsetHeight);
    }
    if(data.film!=null)watch(Number(data.film));
    if(data.clip!=null)play(Number(data.clip));
  });
  window.addEventListener('hashchange',fromURL);
  new IntersectionObserver(([entry])=>$('#pinned').classList.toggle('stuck',!entry.isIntersecting && entry.boundingClientRect.top<0),
    {rootMargin:'-45px 0px 0px 0px'}).observe($('.versus'));
}
Promise.resolve().then(()=>Promise.all(Object.values(clubs).flatMap(club=>
  club.season.games.map((g,i)=>readGame(club,g,i))
))).then(init).catch(err=>{
  console.error(err);
  $('#load').innerHTML='Couldn’t load both rosters. <button>Try again</button>';
  $('#load button').onclick=()=>location.reload();
});
})();
