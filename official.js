// Mirrors both verified brodie.csv exports so file:// reports work without fetch.
(() => {
  'use strict';
  const columns = ["PTS", "REB", "AST", "STL", "BLK", "FGM", "FGA", "FG%", "2PM", "2PA", "2P%", "3PM", "3PA", "3P%", "FTM", "FTA", "FT%"];
  const reports = {
    opener: [
      ["15","Akhyar",23,0,3,2,0,9,25,36.0,5,12,41.7,4,13,30.8,1,2,50.0],
      ["32","Daniyal",19,4,1,4,0,7,15,46.7,4,9,44.4,3,6,50.0,2,6,33.3],
      ["24","Usman",12,11,5,0,1,6,16,37.5,6,14,42.9,0,2,0.0,0,1,0.0],
      ["12","Nabeel",6,4,0,1,0,3,3,100.0,3,3,100.0,0,0,null,0,0,null],
      ["23","Harris",4,6,1,0,1,2,5,40.0,2,5,40.0,0,0,null,0,0,null],
      ["40","Sarim",2,13,4,2,0,1,10,10.0,1,7,14.3,0,3,0.0,0,0,null],
      ["0","Zaid",0,9,2,2,1,0,5,0.0,0,5,0.0,0,0,null,0,0,null],
      ["","Elite",66,47,16,11,3,28,79,35.4,21,55,38.2,7,24,29.2,3,9,33.3]
    ],
    ballerz: [
      ["15","Akhyar",25,2,4,1,0,10,18,55.6,5,5,100.0,5,13,38.5,0,1,0.0],
      ["6","Moazzam",23,4,3,1,0,10,22,45.5,10,19,52.6,0,3,0.0,3,6,50.0],
      ["32","Daniyal",14,10,2,1,0,5,13,38.5,1,7,14.3,4,6,66.7,0,0,null],
      ["40","Sarim",12,9,4,0,0,5,15,33.3,4,14,28.6,1,1,100.0,1,2,50.0],
      ["23","Harris",6,5,0,0,1,3,9,33.3,3,9,33.3,0,0,null,0,0,null],
      ["0","Zaid",2,7,1,2,1,1,3,33.3,1,2,50.0,0,1,0.0,0,0,null],
      ["12","Nabeel",0,14,1,2,0,0,4,0.0,0,4,0.0,0,0,null,0,0,null],
      ["","Elite",82,51,15,7,2,34,84,40.5,24,60,40.0,10,24,41.7,4,9,44.4]
    ],
  };
  window.brodieBox = (game,people,stat) => {
    const rows=reports[game];
    if(!rows || rows.length!==Object.keys(people).length+1)return null;
    const lines=Object.create(null);
    for(const [number,name,...values] of rows){
      if(number && people[number]?.name!==name)return null;
      lines[number]=Object.fromEntries(columns.map((key,i)=>[key,values[i]]));
    }
    const team=lines[''];
    const summary=document.querySelector('#box .teamStats');
    const note=document.querySelector('#box .fine span');
    const csv=document.querySelector('#box a[download]');
    const filmSummary=summary.innerHTML,filmNote=note.textContent,filmDownload=csv.download;
    const officialSummary=['FG','3P','FT'].map(k=>
      `<div><span>Elite ${k}</span><b>${stat(team,k)}</b><strong>${stat(team,k+'%')}</strong></div>`
    ).join('');
    const officialNote=game==='opener'
      ? 'Brodie final 66–43. The film count is 66–42.'
      : 'Brodie final 82–30. The film count is 81–32.';
    function show(active){
      summary.innerHTML=active?officialSummary:filmSummary;
      note.textContent=active?officialNote:filmNote;
      csv.href=active?'brodie.csv':'stats.csv';
      csv.download=active?'Elite Brodie.csv':filmDownload;
    }
    return {lines,team,show};
  };
})();
