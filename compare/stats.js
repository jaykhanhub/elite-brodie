// Each team owns its jerseys. A player's season log lists appearances, not scheduled games.
window.makeComparison = function makeComparison(teams) {
  const counts = 'PTS REB AST STL BLK TO PF ORB DRB +/- H1 H2 PITP FGM FGA 2PM 2PA 3PM 3PA FTM FTA DFGM DFGA MISS'.split(' ');
  const tenth = (x,n=1) => Math.sign(x)*Math.round(Math.abs(x)*10/n)/10;
  const percent = (m,a) => a ? tenth(100*m,a) : null;
  function seasonLines(rows) {
    const GP = rows.length;
    const sum = fn => rows.reduce((a,b)=>a+fn(b),0);
    const seconds = sum(s=>{
      const [m,sec] = s.MIN.split(':').map(Number);
      return 60*m+sec;
    });
    const total = {GP,MIN:Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};
    for(const k of counts) total[k]=sum(r=>r[k]);
    for(const k of ['FG','2P','3P','FT','DFG']) total[k+'%']=percent(total[k+'M'],total[k+'A']);
    total['eFG%']=percent(2*total.FGM+total['3PM'],2*total.FGA);
    total['TS%']=percent(25*total.PTS,50*total.FGA+22*total.FTA);
    for(const k of ['D2','D3']) total[k]=[0,1].map(i=>sum(r=>Number(r[k].split('/')[i]))).join('/');
    const avg = {...total,MIN:tenth(seconds,GP*60)};
    for(const k of counts) avg[k]=tenth(total[k],GP);
    return {avg,total};
  }
  return Object.entries(teams).flatMap(([team,data])=>data.season.people.map(person=>{
    const jersey=String(person.Jersey), name=person.Name, id=team+'-'+jersey;
    const games=person.log.map(({game})=>{
      const match=data.season.games[game];
      const report=data.games[game].people[jersey];
      if (!report || report.name!==name) throw Error('Mismatched player in '+match.opp);
      return {...report.line,GP:1,game,grades:report.grades,mark:report.mark,match,
        film:match.link+name.toLowerCase()+'.mp4'};
    });
    if (!games.length || games.length!==person.GP) throw Error('Missing appearances for '+name);
    return {team,id,jersey,name,games,...seasonLines(games)};
  }));
};
