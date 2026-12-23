(() => {
'use strict';
const {team,people,games} = window.season;
const $ = s => document.querySelector(s);
const tabs = Array.from(document.querySelectorAll('.choices button'));
const scored=g=>g.result??g.pts;
const conceded=g=>g.resultAgainst??g.against;
const wins = games.filter(g => scored(g) > conceded(g)).length;
const slug = p => p.Name.toLowerCase();
const stat = (p,k) => {
  const value = p[k];
  if (value == null) return '–';
  if (typeof value === 'string' || k==='GP') return value;
  return (k==='+/-' && value>0 ? '+' : '') + value.toFixed(1) + (k.endsWith('%')?'%':'');
};
function tiles(p,metrics){
  return metrics.map(([key,label]) => '<div><b>'+stat(p,key)+'</b><span>'+label+'</span></div>').join('');
}
$('#record').textContent=wins+'–'+(games.length-wins);
$('#scope').textContent=games.length+' games · Film stats';
$('#results').innerHTML=games.slice().reverse().map(g=>
  '<a href="'+g.link+(/^\.\.\/(?:index\.html)?$/.test(g.link)?'#top':'')+'"><time>'+g.day+'</time><b>'+g.opp+'</b><strong>'+(scored(g)>conceded(g)?'W':'L')+'</strong><span>'+scored(g)+'–'+conceded(g)+'</span><i aria-hidden="true">›</i></a>').join('');
$('#teamStrip').innerHTML=tiles(team,[['PTS','Points'],['REB','Rebounds'],['AST','Assists'],['OPP','Opp. points'],['+/-','Margin'],['DFG%','Guarded FG']]);
const views = [
  {
    keys:['GP','PTS','REB','AST','STL','BLK','TO','MIN','+/-','FG%','3P%','FT%'],key:'PTS',
    note:'Averages use games played. Minutes and plus/minus are estimates.'
  },{
    keys:['GP','FG%','FG','3P%','3P','2P%','2P','FT%','FT','eFG%','TS%'],key:'FG%',
    note:'Shooting splits show total makes and attempts. A dash means no attempts.'
  },{
    keys:['GP','DFG%','DFG','DRB','STL','BLK','PF'],key:'DFG%',asc:true,
    note:'Opponents shot '+team.Opp+' ('+stat(team,'Opp%')+') overall, including '+team.DFG+' guarded and '+team.Open+' open. Rebounds, steals, blocks and fouls are per game.'
  }
];
const advanced={
  keys:['MVP','GmSc','PER','TS%','USG%','AST/TO','TOV%','STOCKS','DeFG%','3PAr','FTr'],key:'MVP',
  note:'Loading advanced stats…'
};
views.push(advanced);
const button=document.createElement('button');
button.textContent='Advanced';
button.setAttribute('aria-pressed','false');
$('.choices').append(button);
tabs.push(button);
const guide=$('#guide').textContent;
document.addEventListener('DOMContentLoaded',async()=>{
  try{
    const {players,missing}=await window.leagueData;
    const club=$('.compareNav').dataset.team;
    const scores=Advanced.ladder(players).at(-1).rows.filter(r=>r.p.team===club);
    advanced.rows=people.map(person=>{
      const row=scores.find(({p})=>p.name===person.Name&&p.jersey===String(person.Jersey));
      if(!row)throw Error('Missing season player');
      return {...person,...row.p.avg,MVP:row.score};
    });
    advanced.note='';
    advanced.warning=missing?.length?'Some teams are unavailable. Ranks and estimates reflect loaded teams only.':'';
  }catch{
    advanced.note='Advanced stats unavailable. Reload to try again.';
  }
  if(views[view]===advanced)render();
});
const titles={PTS:'PPG',REB:'RPG',AST:'APG',STL:'SPG',BLK:'BPG',TO:'TOPG',MIN:'MPG',DFG:'Guarded',DRB:'DREB'};
const info={MVP:'Season MVP score out of 100',GP:'Games played',DFG:'Guarded makes / attempts', 'DFG%':'Opponent shooting when guarded',MIN:'Minutes per game', DRB:'Defensive rebounds per game','eFG%':'Effective field goal percentage','TS%':'True shooting percentage'};
let view=0,key=views[0].key,dir=-1;
function render(){
  const {keys,note,rows:lines=people}=views[view];
  const showAdvanced=views[view]===advanced;
  const metrics=showAdvanced?window.Advanced?.info:{};
  document.querySelectorAll('.seasonSave,#averages .download').forEach(a=>a.hidden=showAdvanced);
  const unavailable=showAdvanced&&!advanced.rows;
  $('.tableWrap').hidden=unavailable;
  $('#guide').textContent=unavailable?note:showAdvanced?(advanced.warning||'Pick a player for the MVP breakdown.'):guide;
  if(unavailable){
    $('#calc').textContent='';
    return;
  }
  const number = p => typeof p[key]==='string'?Number(p[key].split('/')[1]):p[key];
  const rows=lines.slice().sort((a,b)=>{
    if (number(a)==null || number(b)==null) return (number(a)==null)-(number(b)==null);
    return (number(a)-number(b))*dir || (showAdvanced?a.Name.localeCompare(b.Name):b.GP-a.GP || b.PTS-a.PTS);
  });
  const value=(p,k)=>metrics[k]?Advanced.format(p,k,'avg'):stat(p,k);
  const cells = p => keys.map(k=>'<td'+(key===k?' class="focus"':'')+'>'+value(p,k)+'</td>').join('');
  const headers=keys.map(k=>{
    const sort = k===key?' aria-sort="'+(dir>0?'ascending':'descending')+'"':'';
    const label = metrics[k]?.short||titles[k]||k;
    const tip = metrics[k]?.label || info[k] || (typeof team[k]==='string'?label+' · Sort by attempts':label);
    return '<th scope="col"'+sort+'><button data-key="'+k+'" title="'+tip+'">'+label+(k===key?(dir>0?' ↑':' ↓'):'')+'</button></th>';
  });
  $('#table').innerHTML='<thead><tr><th scope="col">Player</th>'+headers.join('')+'</tr></thead><tbody>'+
    rows.map(p=>'<tr><th scope="row"><a href="#'+slug(p)+(showAdvanced?'/advanced':'')+'" aria-haspopup="dialog"><span>'+p.Jersey+'</span>'+p.Name+'</a></th>'+cells(p)+'</tr>').join('')+
    '</tbody>'+(showAdvanced?'':'<tfoot><tr><th scope="row">Elite</th>'+cells(team)+'</tr></tfoot>');
  $('#calc').textContent=note;
  if(showAdvanced){
    const help=key==='MVP'?'MVP is scored out of 100. Game Score and stocks are per game. PER* and usage are estimates.':metrics[key]?.help||info[key]+'.';
    $('#calc').textContent+=help;
  }
}
tabs.forEach((btn,i)=>btn.onclick=()=>{
  view=i;key=views[i].key;dir=views[i].asc?1:-1;
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  render();$('.tableWrap').scrollLeft=0;
});
$('#table').addEventListener('click',event=>{
  const btn=event.target.closest('button');
  if(!btn)return;
  const next=btn.dataset.key;
  dir=key===next?-dir:(next==='DFG%'||window.Advanced?.info[next]?.low)?1:-1;
  key=next;render();
  $('#table [aria-sort] button').focus({preventScroll:true});
});
render();

const modal=$('#player');
let origin=null;
function stopFilm(){
  const v=$('#seasonVideo');
  if(!v?.hasAttribute('src'))return;
  v.pause();v.removeAttribute('src');v.load();
}
function comparisonPanels(p,comps){
  const sample=p.GP===1?'One game so far · Early read':'Based on '+p.GP+' games · Compare the plays';
  const tabs='<div class="cardTabs" role="group" aria-label="Player card view"><button aria-controls="statsPanel" id="statsButton">Game log</button>'+
    '<button aria-controls="nbaPanel" id="nbaButton"><span aria-hidden="true">'+comps.map(c=>'<img src="'+c.img+'" alt="">').join('')+'</span>NBA comps</button>'+
    '<button aria-controls="advancedPanel" id="advancedButton">Advanced</button></div>';
  const body='<section id="nbaPanel" aria-label="NBA style matches" hidden><p id="sample">'+sample+'</p>'+
    comps.map(c=>'<article><a class="photo" href="'+c.profile+'" target="_blank" rel="noopener" aria-label="'+c.nba+' on NBA.com"><img src="'+c.img+'" alt="'+c.nba+'"></a>'+
      '<div><small>'+c.trait+'</small><h3>'+c.nba+'</h3><p>'+c.text+'</p><div class="playDates">'+
      c.plays.map(x=>'<button data-play="'+x.src+'" aria-label="Watch '+c.trait+' against '+games[x.game].opp+'"><i aria-hidden="true"></i>'+games[x.game].day+'</button>').join('')+
      '</div></div></article>').join('')+'</section>';
  const film='<section id="filmPanel" hidden><button id="backToComps">‹ &nbsp; Back to NBA comps</button>'+
    '<video id="seasonVideo" playsinline controls preload="none"></video><small id="seasonSubject">'+p.Name+'</small><h3 id="playTitle"></h3><p id="playDetail"></p>'+
    '<div class="playDates" id="switchFilm"></div></section>';
  return {tabs,body,film};
}
function wireCard(p,comps,initial){
  const buttons=[$('#statsButton'),$('#nbaButton'),$('#advancedButton')];
  const sections=['','nba','advanced'];
  let lastPlay;
  function pane(section,write){
    stopFilm();
    $('#statsPanel').hidden=section!=='';
    $('#nbaPanel').hidden=section!=='nba';
    $('#advancedPanel').hidden=section!=='advanced';
    $('#filmPanel').hidden=true;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',section===sections[i]));
    if(write){
      const target='#'+slug(p)+(section?'/'+section:'');
      try{history.replaceState(history.state,'',target)}catch{location.hash=target}
    }
    modal.scrollTop=0;
  }
  buttons.forEach((b,i)=>b.onclick=()=>pane(sections[i],true));
  function play(c,x){
    const v=$('#seasonVideo'),g=games[x.game],seconds=Math.round(x.time);
    $('#nbaPanel').hidden=true;$('#filmPanel').hidden=false;
    $('#playTitle').textContent=c.trait;
    $('#playDetail').textContent=g.day+' · '+g.opp+' · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    v.setAttribute('aria-label',p.Name+' vs '+g.opp+' · '+c.trait);
    $('#switchFilm').replaceChildren();
    for(const other of c.plays.filter(o=>o!==x)){
      const b=document.createElement('button');
      b.textContent='Compare with '+games[other.game].day+'  ›';
      b.onclick=()=>play(c,other);
      $('#switchFilm').append(b);
    }
    modal.scrollTop=0;v.src=x.src;
    v.play().catch(()=>{ /* Native controls remain available if autoplay is off. */ });
    $('#backToComps').focus({preventScroll:true});
  }
  for(const button of document.querySelectorAll('#nbaPanel [data-play]')){
    const comp=comps.find(c=>c.plays.some(x=>x.src===button.dataset.play));
    button.onclick=()=>{lastPlay=button;play(comp,comp.plays.find(x=>x.src===button.dataset.play))};
  }
  $('#backToComps').onclick=()=>{pane('nba',false);lastPlay?.focus()};
  pane(sections.includes(initial)?initial:'',false);
}
function closeCard(){
  stopFilm();
  if(history.state?.seasonCard) history.back();
  else {history.replaceState(null,'',location.pathname+location.search);route()}
}
function route(){
  stopFilm();
  const [who,section]=location.hash.slice(1).split('/');
  const p=people.find(person=>slug(person)===who);
  if(!p){
    if(modal.open)modal.close();
    if(origin){origin.focus({preventScroll:true});origin=null}
    return;
  }
  const log=games.map((g,i)=>{
    const s=p.log.find(line=>line.game===i);
    const head='<span class="gameID"><small>'+g.day+'</small>'+g.opp+'</span>';
    if (!s) return '<div class="logRow inactive">'+head+'<span>Did not play</span></div>';
    return '<a class="logRow" href="'+g.link+'#'+slug(p)+'">'+head+
      ['PTS','REB','AST'].map(k=>'<b>'+s[k]+'</b>').join('')+'<span class="openFilm">Film&nbsp; ›</span></a>';
  });
  const comps=window.matches.find(e=>e.name===p.Name).comps;
  const panels=comparisonPanels(p,comps);
  $('#card').innerHTML='<div class="cardHead"><div><small>Elite &nbsp; / &nbsp; '+p.GP+(p.GP===1?' game':' games')+'</small><h2 id="playerName">'+p.Name+'</h2></div>'+
    '<div class="jersey">#'+p.Jersey+'</div><button autofocus class="exit" aria-label="Close player card">×</button></div>'+
    '<div class="cardBody"><div class="strip">'+tiles(p,[['PTS','PPG'],['REB','RPG'],['AST','APG'],['STL','SPG'],['BLK','BPG']])+'</div>'+
    panels.tabs+'<section id="statsPanel"><div class="splits">'+[['FG','Field goals'],['3P','Threes'],['FT','Free throws'],['DFG','Guarded FG']].map(([k,label])=>
       '<div><span>'+label+'</span><strong>'+p[k]+'</strong><b>'+stat(p,k+'%')+'</b></div>').join('')+'</div>'+
    '<div class="logRow heading"><h3>Game log</h3><small>Pts</small><small>Reb</small><small>Ast</small></div>'+log.reverse().join('')+'</section>'+panels.body+panels.film+'<section id="advancedPanel" aria-label="Advanced stats" hidden></section></div>';
  wireCard(p,comps,section);
  $('.exit').onclick=closeCard;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
$('#table').addEventListener('click',event=>{
  const a=event.target.closest('a');
  if(!a||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();origin=a;
  try{history.pushState({seasonCard:true},'',a.hash)}catch{location.hash=a.hash}
  route();
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeCard()});
modal.addEventListener('click',e=>{if(e.target===modal)closeCard()});
window.addEventListener('pagehide',stopFilm);
window.addEventListener('hashchange',route);
// The initial route has already opened the card. Late images must not reset it.
window.addEventListener('pageshow',event=>{if(event.persisted)route()});
route();
})();
