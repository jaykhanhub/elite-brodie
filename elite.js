(() => {
'use strict';
  if(document.getElementById('leagueHome'))return;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const {people, shots, team, extra} = window.ELITE;
const order = [0,12,15,23,24,32,40];
const stamp = t => Math.floor(Math.round(t)/60)+':'+String(Math.round(t)%60).padStart(2,'0');
const symbol = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const personId = n => people[n].name.toLowerCase();
const beat = src => [...shots,...extra].find(s => s.src===src || s.t===src);
const video = $('#video'), cinema = $('#cinema');
const compares = {
  15:[['Damian Lillard','Half of Akhyar’s 24 shots came from deep. When #14 backs up to protect the drive, Akhyar pulls up from the right wing.','akhyar'],['Stephen Curry','After the miss he drifts back behind the arc. Usman gets the board and the defense has already lost him.','usman']],
  32:[['Klay Thompson','Six of Daniyal’s 15 shots were threes. He beats the defense to the right corner and sets his feet before Akhyar finds him.','daniyal'],['Desmond Bane','He follows a missed three with a hard drive. Same defender, same spot, different answer to the closeout.',2630.8]],
  24:[['Draymond Green','Two defenders collapse on the board. Usman turns away from the traffic and finds the open shooter.','usman'],['Domantas Sabonis','Five assists and no turnovers. Usman holds the second defender just long enough for Daniyal to cut behind him along the baseline.',1665.5]],
  23:[['Josh Hart','Three offensive boards for Harris. He slips in from the weak side while the shooter is still landing and gets the ball right back to Daniyal.',2630.8],['Bruce Brown','He starts in the corner and attacks the baseline before the big can rotate. One dribble creates a short jumper.','harris']],
  40:[['Kevin Love','Sarim throws to the space ahead of Akhyar for a layup. That pass was one of three assists on a night when his own jumper stayed cold.','sarim'],['Al Horford','With his back to the basket he spots the wing opening up. One inside-out pass gives Daniyal a clean three.','kick']],
  12:[['Kevon Looney','Nabeel gets inside position while the shot is still up. Three blue jerseys are there and he still gets two hands on it.',1432.2],['Daniel Gafford','All six points came in the paint. As the defender turns toward the post, Nabeel slips behind him and gives Zaid a target at the rim.','zaid']],
  0:[['Alex Caruso','Zaid stole the ball four times. Here he moves before the entry pass leaves the guard’s hands and finds Harris in stride.',2070.6],['T.J. McConnell','He never gives the inbounder a free pass. Watch him steal it and take back two misses on the same trip.',2361.8]]
};
const clock = {usman:267,zaid:3132.8,sarim:2873.1};
const descs = {
  0:[3213.8],12:[],15:[764.1,1617.3],23:[],24:[1590.4,2446.5],32:[1116.2],40:[2218.6]
};
const moves = {rim:'At the rim',paint:'Inside the paint',wingL:'Left wing three',wingR:'Right wing three',top:'Top of the arc',midC:'Pull-up jumper',midR:'Right side jumper',midL:'Left side jumper',cornerR:'Corner three',ft:'Free throw'};
let queue=[],index=0,speed=1,autoplay=true,active=15,boxTab=0,sortKey='PTS',direction=-1;
function shotTitle(s){
  return s.title || moves[s.z] || 'Shot attempt';
}
function shotCategory(s) {
  return s.cat || (s.v===1?'FT':s.v+'PT')+' · '+(s.m?'Made':'Missed');
}
// Mobile Safari needs local byte seeking when the media host sends full MP4s.
const hosted=location.protocol!=='file:';

let playId=0,pending=null,prepared=null,mediaURL=null,loadingTimer=0;
function releaseSource(){
  clearTimeout(loadingTimer);
  $('#buffer').hidden=true;
  video.onerror=video.onplaying=video.onwaiting=null;
  video.pause();
  video.removeAttribute('src');
  if(mediaURL)URL.revokeObjectURL(mediaURL);
  mediaURL=null;
  pending?.abort();pending=null;
}
function fetchClip(src){
  const ctl=new AbortController();
  const blob=fetch(src,{signal:ctl.signal}).then(r=>r.ok?r.blob():null).catch(()=>null);
  return {src,ctl,blob};
}
function setFilm(i){
  const token=++playId,src=queue[i].src+'.mp4',next=queue[i+1];
  const cached=prepared?.src===src?prepared:null;
  if(!cached)prepared?.ctl.abort();
  prepared=null;
  releaseSource();
  const loading=()=>{
    clearTimeout(loadingTimer);
    loadingTimer=setTimeout(()=>{if(token===playId)$('#buffer').hidden=false},280);
  };
  const ready=()=>{clearTimeout(loadingTimer);$('#buffer').hidden=true};
  loading();
  video.onwaiting=loading;
  video.oncanplay=ready;
  video.onplaying=()=>{
    if(token!==playId)return;
    ready();
    if(next&&hosted&&!prepared&&!navigator.connection?.saveData&&typeof fetch==='function'){
      prepared=fetchClip(next.src+'.mp4');
    }
  };
  const failed=()=>{
    ready();
    $('#clipNote').textContent='Video unavailable. Open the clip with the save link above.';
  };
  function playURL(url,retry){
    if(token!==playId)return;
    video.onerror=()=>{
      if(token!==playId)return;
      if(retry&&mediaURL)playURL(src,false);
      else if(retry&&hosted)useBlob(null,false);
      else failed();
    };
    video.src=url;
    video.defaultPlaybackRate=video.playbackRate=speed;
    video.play().catch(e=>{
      if(token===playId && e.name==='NotAllowedError')ready();
    });
  }
  async function useBlob(cached,retry){
    const req=cached||fetchClip(src);
    pending=req.ctl;
    const blob=await req.blob;
    if(token!==playId)return;
    pending=null;
    if(blob?.size){
      mediaURL=URL.createObjectURL(blob);
      playURL(mediaURL,retry);
    }else if(retry)playURL(src,false);
    else failed();
  }
  if(cached)useBlob(cached,true);
  else playURL(src,true);
}
function showClip(i){
  index=i;
  const x=queue[i], many=queue.length>1;
  $('#counter').textContent=many?`${i+1} / ${queue.length}`:x.src==='reel'?'Game reel':'Film room';
  $('#clipType').textContent=x.cat==='Open three'?'Team  /  Open shot  /  '+stamp(x.t):x.n!=null?`${people[x.n].name}  /  ${shotCategory(x)}  /  ${stamp(x.t)}`:'Oakville D5   /   Dec 13';
  $('#clipName').textContent=shotTitle(x);
  $('#clipNote').textContent=x.note||'';
  $('#saveClip').href=x.src+'.mp4';
  $('#saveClip').download=(x.n!=null?people[x.n].name+' '+stamp(x.t).replace(':','-'):x.t?'Elite '+stamp(x.t).replace(':','-'):'Elite highlights')+'.mp4';
  $('#saveClip').textContent=x.src==='reel'?'Save reel':'Save clip';
  $('#continuous').hidden=!many;
  $('#prev').hidden=$('#next').hidden=!many;
  $('#prev').disabled=i===0;
  $('#next').disabled=i===queue.length-1;
  $('#lead').pause();$('#lead').classList.remove('playing');
  const upcoming=queue[i+1];
  $('#onDeck').hidden=!upcoming;
  $('#onDeck b').textContent=upcoming?shotTitle(upcoming)+' · '+stamp(upcoming.t):'';
  $('#cinema').scrollTop=0;
  setFilm(i);
}
function start(s,list=[s],playAll=false){
  if(playAll){autoplay=true;$('#continuous').setAttribute('aria-pressed','true')}
  queue=list; speed=1;
  $('#speed').textContent='1× speed';
  if(!cinema.open)cinema.showModal();
  showClip(Math.max(0,queue.indexOf(s)));
}
$('#next').onclick=$('#onDeck').onclick=()=>{if(index+1<queue.length)showClip(index+1)};
$('#prev').onclick=()=>showClip(index-1);
$('#continuous').onclick=()=>{
  autoplay=!autoplay;
  $('#continuous').setAttribute('aria-pressed',autoplay);
};
$('#speed').onclick=()=>{
  speed=speed===1?.5:speed===.5?.25:1;
  video.playbackRate=speed;
  $('#speed').textContent=speed+'× speed';
};
video.onended=()=>{if(autoplay && index<queue.length-1)showClip(index+1)};
cinema.onclose=()=>{
  ++playId;
  prepared?.ctl.abort();prepared=null;
  releaseSource();
  video.load();
};
$$('dialog').forEach(d=>{
  d.querySelector('.quit').onclick=()=>d.close();
  d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
});
document.addEventListener('keydown',e=>{
  if(!cinema.open||e.target===video)return;
  if(e.key==='ArrowRight'&&index<queue.length-1)showClip(index+1);
  if(e.key==='ArrowLeft'&&index>0)showClip(index-1);
});
$('#watch').onclick=$('#heroFilm').onclick=()=>start({title:'Elite vs CLK Steppers · Film count 66–42',src:'reel'});
$('#swingPlay').onclick=()=>start(beat('akhyar'),['akhyar','left','reset'].map(beat),true);
$$('.explain').forEach(b=>b.onclick=()=>$('#methods').showModal());
let toastTimer;
async function share(fragment){
  const url = location.href.split('#')[0]+fragment;
  const title = fragment && fragment!=='#top' ? people[active].name+' · Elite film' : document.title;
  if(location.protocol==='file:')return notify('Share the site link or send the ZIP folder.');
  if(navigator.share) {
    try {await navigator.share({title,url});return} catch(e){if(e.name==='AbortError')return}
  }
  try {await navigator.clipboard.writeText(url);notify('Link copied')}catch{window.prompt('Copy link',url)}
}
function notify(t){
  const toast=$('#toast');toast.textContent=t;toast.classList.add('on');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('on'),2600);
}
$('#shareGame').onclick=()=>share('#top');
$('.sharePerson').onclick=()=>share('#'+personId(active));
const stat = (l,key) => {
  if(['2P','3P','FT','FG','DFG'].includes(key))return l[key+'M']+'/'+l[key+'A'];
  if(l[key]==null)return '–';
  if(key==='+/-'&&l[key]>0)return '+'+l[key];
  if(key.endsWith('%'))return l[key].toFixed(1)+'%';
  return l[key];
};
function allClips(n) {
  const a=people[n],k=personId(n);
  const featured={src:k,cat:a.read[0],title:a.read[1],note:a.read[2],t:clock[k]||beat(k).t,n};
  const helps=(descs[n]||[]).map(beat);
  const list=[...extra.filter(s=>s.n===n&&![1232.5,2824.2].includes(s.t)),...helps,...shots.filter(s=>s.n===n&&s.m&&s.v>1&&s.src!==k)];
  return [featured,...list.sort((a,b)=>a.t-b.t)];
}
const examples={
  0:[3133.8,2266.9,2361.8],12:[2059.5,2015.4,1432.2],15:[734.9,1232.5,2875.3],
  23:[2446.5,197.5,2630.8],24:[1665.5,317.3,941.1],32:[2630.8,2824.2,1446.3],40:[2851.5,1160.7,2239.5]
};
const category=['Offense','Defense','Rebounding'];
function comparison(n){
  return compares[n].map(([name,copy,source],idx)=>{
    const img=window.PORTRAITS?.[name];
    return `<article>${img?`<a class="head" href="${img.profile}" target="_blank" rel="noopener" aria-label="${name} on NBA.com"><img loading="lazy" alt="${name}" src="${img.src}"></a>`:''}
      <div><h3>${name}</h3><p>${copy}</p><button class="link" data-example="${idx}">${symbol('play')} Watch ${people[n].name} · ${stamp(beat(source).t)}</button></div></article>`
  }).join('');
}
function defenseView(n){
  const a=people[n], s=a.line, d=window.ELITE.guard;
  const attempts=d.filter(x=>x.n===n), open=d.filter(x=>x.n==null);
  const root=$('#coverage');
  const line=`<div class="defHeader"><div><span class="small">CLK shooting against ${a.name}</span>
      <h3>${stat(s,'DFG')} <span>${stat(s,'DFG%')}</span></h3></div>
      <div class="defNumbers">${[['Made',s.DFGM],['Missed',s.MISS],['DREB',s.DRB],['STL',s.STL],['BLK',s.BLK]].map(([l,v])=>`<div><b>${v}</b>${l}</div>`).join('')}</div></div>`;
  root.innerHTML=`${line}<div class="guardActions">
    <button id="watchDefense" class="link">${symbol('play')} Every matchup · ${attempts.length}</button>
    <div class="sides"><span>2PT <b>${s.D2}</b></span><span>3PT <b>${s.D3}</b></span></div>
  </div>
  <div id="duels" aria-label="Select a defensive possession">${attempts.map((x,i)=>`<button class="duel ${x.m?'conceded':''}" aria-label="${stamp(x.t)}, CLK ${x.m?'made':'missed'} ${x.v} pointer" data-duel="${i}">
    <b>${x.v}PT · ${x.m?'Made':'Miss'}</b><span>${stamp(x.t)}</span></button>`).join('')}</div>
  <details id="gradeKey"><summary>How we graded defense <span>${a.mark[4]} / 100</span></summary>
    <div class="marks">${['Positioning & help','Shot contests','Stops & boards','Opponent misses'].map((l,i)=>`<div><span>${l}</span><b>${a.mark[i]} / ${[40,25,20,15][i]}</b></div>`).join('')}</div>
    <p>The first 85 points are film judgments. We looked at who stayed in front, helped on time, recovered to shooters and finished stops with rebounds, steals or blocks. The last 15 are the share of guarded shots CLK missed, multiplied by 15. We rounded the total.</p>
    <p>Each shot goes to one defender at release, including a clear late closeout. If help took over, the helper gets the shot. A teammate who got beaten first can still lose positioning points. With ${s.DFGA} attempts against ${a.name}, one shot shifts the percentage by ${(100/s.DFGA).toFixed(1)} points.</p>
    <p>We left ${open.length} open shots out of player totals. CLK shot ${team.DFGM}/${team.DFGA} overall. A missed shot alone doesn’t mean the coverage was good.</p>
    <button class="link" id="lesson">${symbol('play')} Second look · ${stamp(({0:2266.9,12:906.9,15:1232.5,23:1232.5,24:2609.8,32:2824.2,40:3146.1})[n])}</button>
    <p class="scaleKey">A+ 95 · A 90 · A− 85 · B+ 80 · B 75 · B− 70 · C+ 65 · C 60</p>
    <div class="between"><button id="watchOpen" class="link">${symbol('play')} Open looks · ${open.length}</button><a class="link" href="defense.csv" download="Elite defense.csv">Defense CSV</a></div>
  </details>`;
  $('#lesson').onclick=()=>{
    const t=({0:2266.9,12:906.9,15:1232.5,23:1232.5,24:2609.8,32:2824.2,40:3146.1})[n];
    start({...([...d,...extra].find(x=>x.t===t)),n});
  };
  $('#watchDefense').onclick=()=>start(attempts[0],attempts,true);
  $('#watchOpen').onclick=()=>start(open[0],open,true);
  root.querySelectorAll('[data-duel]').forEach(b=>b.onclick=()=>start(attempts[+b.dataset.duel],attempts));
}
function render(n){
  active=n;
  const a=people[n],s=a.line,k=personId(n),read=a.read;
  const clips=allClips(n);
  $('#quick select').value=String(n);
  const reviews=examples[n].map((t,i)=>{
    const play=beat(t);
    if(i===1)return window.ELITE.guard.find(x=>x.t===a.stop);
    if(n===32 && i===0)return {...play,n,title:'Attack the closeout',cat:'Offense',note:'Harris gives it back. Daniyal attacks the defender rushing out and finishes at the rim.'};
    if(n===15 && i===2)return {...play,n,title:'Beat the last man',cat:'Rebounding',note:'Harris secures the board and Sarim throws ahead. Akhyar is already behind the defense when the pass leaves Sarim’s hand.'};
    return {...play,n,cat:category[i],title:play.title||(t===2059.5?'Sell the shot fake':read[0]),note:play.title?play.note:t===2059.5?'Nabeel lets the closeout go by, then takes the baseline and finishes over the help.':read[2]};
  });
  $$('#roster button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===n));
  $('#profile').innerHTML=`
  <div class="profileGrid">
    <div class="film">
      <button class="feature" aria-label="Play ${a.name} highlights">
        <img width="1280" height="720" src="${k}.jpg" alt="${a.name}, ${read[0].toLowerCase()}">
        <span class="watchFilm">${symbol('play')} Play all <b>${clips.length}</b></span>
      </button>
      <div class="nameBand"><h2>${a.name}</h2><strong>#${n}</strong></div>
      <div class="featuredCaption"><b>${read[1]}</b><span>${stamp(clips[0].t)}</span></div>
      <details class="filmList"><summary>All highlights <b>${clips.length}</b></summary>
        <div>${clips.map((x,i)=>`<button data-i="${i}">${symbol('play')}<span>${shotTitle(x)}${x.n!==n?' · '+people[x.n].name:''}</span><b>${stamp(x.t)}</b></button>`).join('')}</div>
      </details>
    </div>
    <div class="report">
      <div class="between"><span class="small">Game report</span><span class="role">${[0,12].includes(n)?'Off the bench':'Starter'} &nbsp; / &nbsp; ${s.MIN} min</span></div>
      <div class="numbers">${['PTS','REB','AST','STL','BLK'].map(x=>`<div><b>${s[x]}</b>${x}</div>`).join('')}</div>
      <div class="shotsLine">${['FG','3P','FT','TO','+/-'].map(x=>`<div>${x} <b>${stat(s,x)}</b></div>`).join('')}</div>
      <a class="defLine" href="#coverage" aria-label="Defensive matchups for ${a.name}"><span>Guarded FG</span><b>${stat(s,'DFG')}</b><strong>${stat(s,'DFG%')}</strong><span>DREB <b>${s.DRB}</b></span></a>
      <p class="summary">${a.intro}</p>
      <div class="grades">${a.grades.map((g,i)=>`<a href="#${category[i].toLowerCase()}"><span>${category[i]}</span><b>${g}</b></a>`).join('')}</div>
      <div class="reportLinks"><a href="#court">Shot chart</a><a href="#matches">NBA comps</a><a href="#box">Full stats</a><a class="seasonLink" href="season/#${k}">Season</a></div>
    </div>
  </div>
  <div class="block" id="reads"><div class="between"><h2>Film breakdown</h2><span class="numLabel">#${n} &nbsp; ${a.name}</span></div>
    <div class="teamRead">${category.map((c,i)=>`<article id="${c.toLowerCase()}"><h3>${c} <b>${a.grades[i]}</b></h3><p>${read[5+i]}</p><button class="link" data-read="${i}">${symbol('play')} Watch play · ${stamp(reviews[i].t)}</button></article>`).join('')}</div>
    <section id="coverage" aria-label="Guarded shooting"></section>
    <div class="tip"><b>Next game</b><span>${read[8]}</span></div>
  </div>
  <div class="block" id="matches"><div class="between"><h2>NBA style matches</h2><span class="numLabel">${a.name}</span></div><div class="pairs">${comparison(n)}</div></div>`;
  $('.feature').onclick=()=>start(clips[0],clips,true);
  $$('[data-i]').forEach(b=>b.onclick=()=>start(clips[+b.dataset.i],clips));
  $$('[data-read]').forEach(b=>b.onclick=()=>start(reviews[+b.dataset.read],reviews));
  $$('[data-example]').forEach(b=>b.onclick=()=>{
    const c=compares[n][+b.dataset.example];
    const film=beat(c[2]);
    start({...film,n,title:people[n].name+' · '+c[0],note:c[1],cat:'Style match'});
  });
  defenseView(n);
  window.drawCourt(n,shots,people,start);
  drawTable();
  refreshLinks();
}
const headings=[
  ['PTS','REB','AST','STL','BLK','TO','PF','ORB','DRB','MIN','+/-'],
  ['FG','FG%','2P','2P%','3P','3P%','FT','FT%','eFG%','TS%'],
  ['DFG%','DFG','MISS','D2','D3','DRB','STL','BLK','PF','MIN'],
  ['H1','H2','PITP','ORB','DRB','TO','MIN','+/-'],
  ['PTS','REB','AST','STL','BLK','FG','2P','3P','FT','FG%','3P%','FT%']
];
const labels={'DFG%':'Opponent field goal percentage','DFG':'Opponent makes and attempts','MISS':'Opponent misses','D2':'Opponent two-point makes and attempts','D3':'Opponent three-point makes and attempts','PITP':'Points in the paint','H1':'First half points','H2':'Second half points','MIN':'Estimated minutes','+/-':'Estimated plus/minus','TS%':'True shooting','eFG%':'Effective field goal percentage','PF':'Personal fouls','ORB':'Offensive rebounds','DRB':'Defensive rebounds'};
// Keep FG allowed on all possessions separate from primary-defender results.
function shootingAllowed(attempts){
  const made = list=>list.reduce((sum,x)=>sum+x.m,0);
  const split = v=>{
    const list=attempts.filter(x=>x.v===v);
    return made(list)+'/'+list.length;
  };
  const makes=made(attempts);
  return {DFGM:makes,DFGA:attempts.length,'DFG%':attempts.length?100*makes/attempts.length:null,
    MISS:attempts.length-makes,D2:split(2),D3:split(3)};
}
const brodie=window.brodieBox?.('opener',people,stat);
const defended=shootingAllowed(window.ELITE.guard.filter(x=>x.n!=null));
function drawTable(){
  const keys=headings[boxTab];
  const lineOf=n=>boxTab===4?brodie.lines[n]:people[n].line;
  const value=l=>['D2','D3'].includes(sortKey)?parseInt(l[sortKey]):sortKey==='MIN'?l.MIN.split(':').reduce((a,v)=>a*60+Number(v),0):l[sortKey]??l[sortKey+'M']??null;
  const list=[...order].sort((a,b)=>{
    const x=value(lineOf(a)),y=value(lineOf(b));
    if(x==null||y==null)return x===y?0:x==null?1:-1;
    return (x-y)*direction;
  });
  const cells=l=>keys.map(k=>`<td class="${k===sortKey?'focus':''}">${stat(l,k)}</td>`).join('');
  $('#table').innerHTML=`<thead><tr><th>Player</th>${keys.map(k=>`<th ${k===sortKey?'aria-sort="'+(direction===1?'ascending':'descending')+'"':''}><button data-stat="${k}" title="${labels[k]||k}">${k}</button></th>`).join('')}</tr></thead>
    <tbody>${list.map(n=>`<tr class="${n===active?'chosen':''}"><th scope="row"><a href="#${personId(n)}"><span>${n}</span>${people[n].name}</a></th>${cells(lineOf(n))}</tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">${boxTab===2?'All shots':'Elite'}</th>${cells(boxTab===4?brodie.team:team)}</tr>
    ${boxTab===2?`<tr class="guardedTotal"><th scope="row">Guarded</th>${cells(defended)}</tr>`:''}</tfoot>`;
  $$('[data-stat]').forEach(b=>b.onclick=()=>{
    direction=b.dataset.stat===sortKey?-direction:-1;
    sortKey=b.dataset.stat;drawTable();
  });
  $$('#table a').forEach(a=>a.onclick=e=>{e.preventDefault();choose(order.find(n=>a.hash==='#'+personId(n)),true)});
}
if(!brodie)$$('.tabs button')[4]?.setAttribute('hidden','');
$$('.tabs button').forEach((b,i)=>b.onclick=()=>{
  if(i===4&&!brodie)return;
  brodie?.show(i===4);
  boxTab=i;sortKey=headings[i][0];direction=i===2?1:-1;
  $('.scoreTabs span').textContent=i===4?'Brodie player totals · As published':i===2?'Opponent shooting · Team includes open shots':'Film stats · Tap a name for the report';
  $$('.tabs button').forEach((v,j)=>v.setAttribute('aria-pressed',i===j));
  drawTable();$('.tableWrap').scrollLeft=0;
  if(location.hash.includes('/box')){try{history.replaceState(null,'',path(active,'box')+'/'+b.textContent.toLowerCase())}catch{}}
});
$('#roster').innerHTML=order.map(n=>`<button data-n="${n}" aria-label="${people[n].name}, number ${n}"><b>${n}</b><span>${people[n].name}</span></button>`).join('');
const quick=$('#quick'), picker=$('#quick select');
picker.innerHTML=order.map(n=>'<option value="'+n+'">#'+n+'  '+people[n].name+'</option>').join('');
const destinations=['players','reads','offense','defense','rebounding','coverage','matches','court','box','swing'];
let recentJump=0, requestedPage;
let currentSection='players',ticking=false;
function path(n,to='players'){
  return '#'+personId(n)+(to==='players'?'':'/'+to);
}
function refreshLinks(){
  for(const a of document.querySelectorAll('header nav a, .grades a, .defLine, .reportLinks a[href^="#"], footer a[href^="#"]:not(.brand), #quick nav a')){
    const to=a.dataset.page||a.hash.slice(1).split('/').at(-1);
    a.dataset.page=to;
    a.setAttribute('href',path(active,to));
  }
  updateBar();
}
function updateBar(){
  ticking=false;
  const below=$('#roster').getBoundingClientRect().bottom<8;
  quick.classList.toggle('visible',below);
  quick.inert=!below;
  const sections=['box','court','matches','coverage','reads'];
  currentSection=sections.find(k=>document.getElementById(k).getBoundingClientRect().top<Math.max(104,innerHeight*.26))||'players';
  quick.querySelectorAll('nav a').forEach(a=>{
    if(a.dataset.page===(currentSection==='coverage'?'reads':currentSection))a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
function scheduleBar(){
  if(!ticking){ticking=true;requestAnimationFrame(updateBar)}
}
window.addEventListener('scroll',scheduleBar,{passive:true});
window.addEventListener('resize',scheduleBar,{passive:true});
function jump(to,smooth=false){
  const el=document.getElementById(to);
  if(el)el.scrollIntoView({block:'start',behavior:smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
  scheduleBar();
}
function navigate(n,to='players',smooth=true){
  const hash=path(n,to);
  if(location.hash!==hash){
    try{history.pushState({player:n},'',hash)}catch{location.hash=hash}
  }
  if(active!==n)render(n);
  recentJump=Date.now();requestedPage=to;
  jump(to,smooth);
}
function choose(n){navigate(n,'players',false)}
picker.onchange=()=>navigate(+picker.value,Date.now()-recentJump<600?requestedPage:currentSection,false);
$('#quickShare').onclick=()=>share(path(active,currentSection)+(currentSection==='box'?'/'+$('.tabs [aria-pressed=true]').textContent.toLowerCase():''));
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-page]');
  if(!a||e.button>0||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  const to=a.dataset.page;
  const target=document.getElementById(to);
  navigate(active,to,Math.abs(target.getBoundingClientRect().top)<window.innerHeight*1.8);
});
$$('#roster button').forEach(b=>b.onclick=()=>choose(+b.dataset.n));
function route(first){
  const [who,where,pane]=location.hash.slice(1).split('/');
  const n=order.find(n=>personId(n)===who);
  const section=n==null?who:(where||'players');
  if(n!=null&&n!==active||first)render(n??15);
  if(section==='box'&&pane){
    const tab=Array.from(document.querySelectorAll('.tabs button')).find(b=>b.textContent.toLowerCase()===pane);
    tab?.click();
  }
  if(destinations.includes(section))requestAnimationFrame(()=>jump(section));
  if(section==='top')requestAnimationFrame(()=>jump('top'));
}
window.addEventListener('hashchange',()=>route(false));
route(true);
const lead=$('#lead');
if(!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.connection?.saveData){
  lead.muted=true;
  lead.src='lead.mp4';
  lead.addEventListener('playing',()=>lead.classList.add('playing'));
  lead.addEventListener('ended',()=>lead.classList.remove('playing'));
  lead.play().catch(()=>{});
}
})();
