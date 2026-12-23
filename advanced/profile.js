(() => {
  'use strict';
  if(document.getElementById('leagueHome'))return;
  const root = new URL('../', document.currentScript.src);
  const card = document.querySelector('#card');
  const host = card || document.querySelector('#profile');
  const team = document.querySelector('.compareNav').dataset.team;
  const mode = card ? 'avg' : 'game';
  const reports = Promise.resolve(window.leagueData).catch(()=>null);
  const keys = ['GmSc','PER','USG%','AST/TO','TOV%','STOCKS','3PAr','FTr','DeFG%'];
  const labels = ['Game Score','Est. PER','Est. usage','AST / TO','Turnover %','Stocks','3PT share','FT rate','Guarded eFG'];
  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const percent = value => Number.isFinite(value) ? value.toFixed(1)+'%' : '–';
  function quickRead(row, line) {
    const peek = element(card?'button':'span',null,'profilePeek');
    const position = row?.place ? (row.tied?'T#':'#')+row.place : '–';
    const score = Number.isFinite(row?.score) ? row.score.toFixed(1) : '–';
    const cells = [
      [card?'MVP rank':'Season MVP',position],
      ['Score / 100',score],
      [card?'TS%':'Game TS%',percent(line['TS%'])],
      card?['Est. PER',Advanced.format(line,'PER',mode)]:['Game Score',Advanced.format(line,'GmSc',mode)]
    ];
    for(const [label,value] of cells){
      const cell=element('span',label);
      cell.append(element('b',value));
      peek.append(cell);
    }
    if(card){
      peek.setAttribute('aria-controls','advancedPanel');
      peek.setAttribute('aria-label',cells.map(pair=>pair.join(' ')).join(', ')+'. View advanced stats and season MVP breakdown.');
      peek.onclick=()=>{
        const tab=card.querySelector('#advancedButton');
        tab.click();
        tab.focus({preventScroll:true});
      };
    }
    return peek;
  }
  function statLink(players,p,line,key) {
    const link=element('a',null,'metricRank');
    const pick=card?p.id:p.id+'@'+line.match.id;
    link.href=new URL('leaders/index.html#'+new URLSearchParams({stat:key,mode,pick}),root).href;
    const value=line[key];
    if(!Number.isFinite(value)){
      link.textContent='View '+Advanced.info[key].label+' rankings';
      return link;
    }
    const peers=card?players.map(person=>person.avg):players.flatMap(person=>person.games);
    const values=peers.map(s=>s[key]).filter(Number.isFinite);
    const place=1+values.filter(v=>Advanced.info[key].low?v<value:v>value).length;
    const tied=values.filter(v=>v===value).length>1;
    link.textContent=(card?'Season rank':'Single-game rank')+' '+(tied?'Tied #':'#')+place+' of '+values.length;
    return link;
  }
  function metrics(p, line, players) {
    const grid = element('div', null, 'advancedGrid');
    const help = element('p', null, 'metricHelp');
    help.setAttribute('aria-live','polite');
    const totals = card ? p.total : line;
    function describe(key) {
      let text = Advanced.info[key].help;
      if (key==='AST/TO' && totals.TO===0) text = totals.AST+' AST, 0 TO. A ratio needs at least one turnover.';
      if (key==='DeFG%' && Number.isFinite(totals.DFGA) && Number.isFinite(totals.DFGM)) {
        text = totals.DFGA ? 'Allowed '+totals.DFGM+' of '+totals.DFGA+' shots. '+text : 'No guarded attempts. '+text;
      }
      if (key==='3PAr' && [totals['3PA'],totals.FGA].every(Number.isFinite))
        text=totals['3PA']+' of '+totals.FGA+' attempts from three. '+text;
      if (key==='FTr' && [totals.FTA,totals.FGA].every(Number.isFinite))
        text=totals.FTA+' FTA on '+totals.FGA+' field goal attempts. '+text;
      if (key==='STOCKS' && [totals.STL,totals.BLK].every(Number.isFinite))
        text=totals.STL+' STL and '+totals.BLK+' BLK '+(card?'this season. Values above are per game.':'this game.');
      if (key==='AST/TO' && totals.TO>0 && Number.isFinite(totals.AST))
        text=totals.AST+' AST and '+totals.TO+' TO. '+text;
      if (key==='GmSc' && card) text='Average across '+p.games.length+' game'+(p.games.length===1?'':'s')+'. '+text;
      help.replaceChildren(statLink(players,p,line,key),element('span',text));
      for (const b of grid.children) b.setAttribute('aria-pressed',b.dataset.metric===key);
    }
    for (const [i,key] of keys.entries()) {
      const button = element('button');
      button.dataset.metric = key;
      button.setAttribute('aria-controls','metricHelp');
      button.append(element('span',labels[i]),element('b',Advanced.format(line,key,mode)));
      button.onclick=()=>describe(key);
      grid.append(button);
    }
    help.id='metricHelp';
    describe('GmSc');
    const section=element('div');
    const sample=element('div',null,'shotSample');
    for(const [label,value] of [['True shooting',percent(line['TS%'])],['Effective FG',percent(line['eFG%'])]]){
      const item=element('span',label);
      item.append(element('b',value));
      sample.append(item);
    }
    const attempts=[totals.FGA,totals.FTA].every(Number.isFinite)?totals.FGA+' FGA / '+totals.FTA+' FTA':'–';
    const volume=element('span',card?'Season volume':'Game volume');
    volume.append(element('b',attempts));
    sample.append(volume);
    section.append(sample,grid,help);
    return section;
  }
  function highs(p) {
    const side = element('div', null, 'personalHighs');
    const list = element('div',null,'recordLinks');
    let tied=false;
    for (const [key, label] of [['GmSc','Game Score'],['PTS','Points'],['REB','Rebounds'],['AST','Assists']]) {
      const games=p.games.filter(g=>Number.isFinite(g[key]));
      if (!games.length) continue;
      const best=Math.max(...games.map(g=>g[key]));
      const leaders=games.filter(g=>g[key]===best);
      const game=leaders.at(-1);
      const link=element('a');
      link.href=game.profile;
      const value=key==='GmSc'?Advanced.format(game,key,'game'):String(best);
      const date=element('span',game.match.day+(leaders.length>1?' ×'+leaders.length:''));
      link.append(element('strong',value),element('b',label),date);
      link.setAttribute('aria-label',label+' high, '+value+' vs '+game.match.opp+', '+game.match.day);
      list.append(link);
      tied ||= leaders.length>1;
    }
    const more=element('a','MVP ladder & efficiency chart','advancedHub');
    more.href=new URL('advanced/index.html#player='+encodeURIComponent(p.id),root).href;
    side.append(element('h3','Season highs'),list);
    if (tied) side.append(element('small','Tied highs link to the latest game.'));
    side.append(more);
    return side;
  }
  function openFromLink() {
    const panel=document.querySelector('#advanced');
    if (!panel || location.hash.split('/')[1]!=='advanced') return;
    panel.open=true;
    requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}));
  }
  async function sync() {
    const num = card ? card.querySelector('.jersey')?.textContent.slice(1)
      : document.querySelector('#roster [aria-pressed=true]')?.dataset.n;
    if (!num) return;
    const who = host.querySelector('#playerName, .nameBand h2').textContent;
    const detail = element('div', 'Loading stats…', 'advancedDetail');
    let heading;
    if (card) {
      card.querySelector('#advancedPanel').replaceChildren(detail);
    } else {
      const panel=element('details');
      panel.id='advanced';
      heading=element('summary');
      heading.append(element('strong','Advanced stats'));
      panel.append(heading, detail);
      host.querySelector('.profileGrid').append(panel);
      openFromLink();
      heading.onclick=()=>{
        if (!panel.isConnected) return;
        const playerHash='#'+encodeURIComponent(who.toLowerCase());
        const target=playerHash+(panel.open?'':'/advanced');
        if (panel.open && location.hash!==playerHash+'/advanced') return;
        if (location.hash!==target) {
          try {history.replaceState(history.state,'',target)} catch {location.hash=target}
        }
      };
    }
    try {
      const data = await reports;
      if (!detail.isConnected) return;
      const partial = Boolean(data.missing?.length);
      const p = data.players.find(person=>person.team===team && String(person.jersey)===num && person.name===who);
      const line=card?p.avg:p.games.find(g=>new URL('index.html',g.match.link).href===new URL('index.html',location.href).href);
      if (!line || !Advanced.info) throw Error('Missing stat line');
      const row=Advanced.ladder(data.players).at(-1)?.rows.find(r=>r.p.id===p.id);
      const peek=quickRead(row,line);
      const warning=()=>element('p','Partial league · Ranks and estimated PER use the teams that loaded.','partialLeague');
      if(card)card.querySelector('#statsPanel').prepend(...(partial?[warning(),peek]:[peek]));
      else heading.append(peek,...(partial?[element('span','Partial league ranks','partialLeague')]:[]));
      detail.replaceChildren(metrics(p,line,data.players),highs(p));
      if(row && Advanced.breakdown){
        const box=element('div',null,'profileMvp');
        box.append(Advanced.breakdown(row));
        detail.prepend(box);
      }
      if(partial)detail.prepend(warning());
      detail.dataset.who=who.toLowerCase();
      const context=host.querySelector(card?'#nbaPanel #sample':'#matches .between');
      if(context){
        const totals=card?p.total:line;
        const strip=element('div',null,'compStats');
        for(const [key,title] of [['3PAr','3PT share'],['AST/TO','AST / TO'],['STOCKS','Stocks']]){
          const value=key==='AST/TO'&&totals.TO===0&&Number.isFinite(totals.AST)
            ? totals.AST+' / 0' : Advanced.format(line,key,mode);
          const stat=element('span',key==='STOCKS'&&card?'Stocks / game':title);
          stat.append(element('b',value));
          strip.append(stat);
        }
        context.after(strip);
      }
    } catch {
      detail.textContent='Advanced stats unavailable. Reload to try again.';
    }
  }
  if (!card) window.addEventListener('hashchange',openFromLink);
  new MutationObserver(sync).observe(host,{childList:true});
  sync();
})();
