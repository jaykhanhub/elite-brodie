// Use the same season logs and game lines as Head to Head, including its
// pooled percentages and appearance counts. The root never depends on the host page.
window.leagueData = (async () => {
  'use strict';
  const root = new URL('../', document.currentScript.src);
  const offline = root.protocol === 'file:';
  const teams = [
    {key:'elite', name:'Elite', folder:'season/'},
    {key:'unc', name:'Unc Squad', folder:'unc-season/'}
  ];
  // Report scripts assign a shared global. Run the trusted stats helper and
  // local files in an isolated document so the open game's data stays intact.
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden','true');
  (document.body || document.documentElement).append(frame);
  function script(url,key) {
    return new Promise((resolve,reject) => {
      const doc = frame.contentDocument;
      const tag = doc.createElement('script');
      tag.async = false;
      tag.src = url;
      tag.onload = () => {
        const payload = frame.contentWindow[key];
        delete frame.contentWindow[key];
        if(payload) resolve(payload);
        else reject(Error('Missing report data'));
      };
      tag.onerror = () => reject(Error('Report unavailable'));
      doc.head.append(tag);
    });
  }
  async function report(url,key) {
    if(offline) return script(url,key);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),9000);
    try {
      const r = await fetch(url,{mode:'same-origin',redirect:'error',cache:'no-cache',signal:controller.signal});
      if(!r.ok) throw Error('Report unavailable');
      const raw = (await r.text()).trim();
      const at = raw.indexOf('=');
      if(raw.slice(0,at).trim() !== 'window.'+key || !raw.endsWith(';')) throw Error('Unexpected report format');
      return JSON.parse(raw.slice(at+1,-1));
    } finally {clearTimeout(timer)}
  }
  async function readTeam({key,name,folder},makeComparison) {
    const seasonURL = new URL(folder,root);
    const season = await report(new URL('stats.js',seasonURL),'season');
    if(season.team.Name !== name) throw Error('Season identity mismatch');
    const ids = new Set();
    season.games = season.games.map(entry => {
      const m = /^\.\.\/(?:([a-z0-9-]+)\/)?(?:index\.html)?$/.exec(entry.link);
      if(!m) throw Error('Invalid game folder');
      const id = m[1] || 'opener';
      if(ids.has(id)) throw Error('Duplicate game');
      ids.add(id);
      return {...entry,id,link:new URL(m[1] ? m[1]+'/' : './',root).href};
    });
    const games = await Promise.all(season.games.map(m => report(new URL('data.js',m.link),'ELITE')));
    const people = makeComparison({[key]:{season,games}});
    if(offline) for(const g of season.games) g.link += 'index.html';
    for(const p of people) {
      const hash = encodeURIComponent(p.name.toLowerCase());
      p.clubName = name;
      if(p.photo)p.photo = new URL(p.photo,root).href;
      p.profile = seasonURL.href + (offline ? 'index.html' : '') + '#' + hash;
      for(const g of p.games) {
        g.hash = hash;
        g.jersey = p.jersey;
        g.profile = g.match.link + '#' + hash;
        g.film = new URL(hash+'.mp4',g.match.link).href;
      }
      annotate(p);
    }
    return {club:{name,base:root.href,games:season.games},people};
  }
  function annotate(p) {
    for(const s of [p.avg,p.total,...p.games]) {
      const sums = s === p.avg ? p.total : s;
      for(const k of ['FG','2P','3P','FT','DFG']) {
        const made = sums[k+'M'], attempts = sums[k+'A'];
        s[k] = [made,attempts].every(Number.isFinite) ? made+'/'+attempts : null;
      }
    }
    // Grade components stay on the same scale in every view.
    ['Position','Contest','Stops','Result','DScore'].forEach((k,i) => {
      for(const g of p.games) g[k] = g.mark?.[i] ?? null;
      p.avg[k] = p.total[k] = p.games.every(g => Number.isFinite(g[k]))
        ? Math.round(p.games.reduce((n,g) => n + Math.round(10*g[k]),0) / p.games.length)/10 : null;
    });
  }
  try {
    const makeComparison = await script(new URL('compare/stats.js?v=advanced',root),'makeComparison');
    const results = await Promise.allSettled(teams.map(t => readTeam(t,makeComparison)));
    const clubs = Object.create(null), players = [], missing = [];
    results.forEach((result,i) => {
      if(result.status === 'rejected') {missing.push(teams[i].name);return}
      clubs[teams[i].key] = result.value.club;
      players.push(...result.value.people);
    });
    if(!players.length) throw Error('No game reports available');
    if(window.Advanced)window.Advanced.enrich(players);
    return structuredClone({clubs,players,missing});
  } finally {frame.remove()}
})();
