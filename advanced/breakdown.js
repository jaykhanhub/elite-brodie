// One scorecard on the weekly ladder and in every player's advanced report.
(() => {
'use strict';
const {weights}=window.Advanced;
const node=(tag,cls,label)=>{
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(label!=null)el.textContent=label;
 return el;
};
const number=(n,d=1)=>Number.isFinite(n)?(Math.round((n+1e-10)*10**d)/10**d).toFixed(d):'–';
const pct=n=>Number.isFinite(n)?number(n*100)+'%':'–';
const count=(n,word,plural=word+'s')=>n+' '+(n===1?word:plural);
function explain(row,index){
 const {position,contest,DFGM,DFGA,threes,STL,BLK,film,stops,guarded,shots,ts,
  PTS,FGA,FTA,AST,TO,REB,wins,ties}=row.inputs;
 const g=row.played.length;
 const games=g+(g===1?' game':' games');
 if(row.parts[index]===null)return ['Missing game data','This player stays unranked until every scoring category has enough data.'];
 switch(index){
  case 0:return [count(PTS,'point')+' in '+games,
    PTS+' ÷ '+g+' = '+number(PTS/g)+' points per game. The maximum is 30.'];
  case 1:return [
    'Defense on film · '+number(film,2)+' / 10',
    'Positioning '+position+'/'+40*g+' and contests '+contest+'/'+25*g+'. Combined, that’s '+(position+contest)+' ÷ '+65*g+' × 10.',
    'Guarded shots · '+number(8*Math.max(0,1-guarded),2)+' / 8',
    (DFGA?'Opponents shot '+DFGM+' for '+DFGA+', including '+count(threes,'made three')+'. ':'No guarded attempts. ')+
    'Each three counts as 1.5 makes. Adding 4 makes and 8 attempts softens small samples. Adjusted eFG is '+pct(guarded)+'. Score 8 × (1 − adjusted eFG), minimum 0.',
    'Steals and blocks · '+number(stops,2)+' / 7',
    count(STL,'steal')+' + '+count(BLK,'block')+' in '+games+'. That’s 7 × '+(STL+BLK)+' ÷ '+4*g+', capped at 7. Each stop counts once.'
   ];
  case 2:return [shots?('True shooting · '+pct(ts)):'No shooting attempts',
    shots?FGA+' FGA + 0.44 × '+FTA+' FTA = '+number(shots,2)+' shooting attempts. True shooting is '+PTS+' ÷ '+number(2*shots,2)+'. '+
    'Multiply 15 by true shooting ÷ 70%, capped at 15. '+(shots<8?'Small sample adjustment × '+number(shots,2)+' ÷ 8. ':'At least 8 attempts, so full credit for the rate. ')+
    'Use the unrounded shooting rate.':'Zero attempts earn zero efficiency points.'];
  case 3:return [count(AST,'assist')+' · '+count(TO,'turnover'),
    '15 × '+AST+' ÷ ('+g+' × 6 + '+TO+'). Full credit takes six assists per game, plus one for each turnover.'];
  case 4:return [count(REB,'rebound')+' in '+games,'10 × '+REB+' ÷ ('+g+' × 12). Twelve per game earns all 10 points.'];
  case 5:return [count(wins,'win')+' · '+count(g-wins-ties,'loss','losses')+(ties?' · '+count(ties,'tie'):''),
    '5 × '+(wins+ties/2)+' ÷ '+g+' '+(g===1?'game':'games')+' played. Each tie counts as half a win.'];
 }
}
function breakdown(row,{hub=false}={}){
 const {parts,score,base,factor,teamGames,played}=row;
 const shell=node(hub?'section':'details','mvpCalc'+(hub?' raceCalc':''));
 shell.dataset.id=row.p.id;
 if(!hub){
   const heading=node('summary','mvpToggle');
   heading.append(node('strong',null,'Season MVP'),node('span',null,row.place?((row.tied?'T':'#')+row.place+'  ·  '+number(score)+' / 100'):'Unranked'));
   shell.append(heading);
 }
 const grid=node('div','mvpGrid');
 grid.setAttribute('role','group');
 grid.setAttribute('aria-label','MVP score breakdown. Select a category for its calculation.');
 const math=node('div','mvpMath');
 math.setAttribute('aria-live','polite');
 const titles=['Offense','Defense','Efficiency','Playmaking','Rebounds','Team wins'];
 function select(i){
  const buttons=Array.from(grid.children);
  const open=buttons[i].getAttribute('aria-pressed')!=='true';
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',open&&i===j));
  math.replaceChildren();
  math.hidden=!open;
  if(!open)return;
  const lines=explain(row,i);
  lines.forEach((line,j)=>math.append(node(j%2?'p':'strong','',line)));
 }
 parts.forEach((points,i)=>{
  const [label,max]=weights[i];
  const tile=node('button','mvpTile');
  tile.type='button';
  tile.dataset.part=i;
  tile.setAttribute('aria-label',label+', '+(points==null?'unavailable':number(points)+' of '+max)+'. Show calculation');
  tile.setAttribute('aria-pressed','false');
  const value=node('span','mvpValue');
  value.append(node('b',null,number(points)),node('small',null,' / '+max));
  const gauge=node('span','mvpMeter');
  const fill=node('i');
  fill.style.width=(points==null?0:100*points/max)+'%';
  gauge.append(fill);
  tile.append(node('span','mvpLabel',titles[i]),value,gauge);
  tile.addEventListener('click',()=>select(i));
  grid.append(tile);
 });
 math.hidden=true;
 const footer=node('details','mvpFactor');
 const summary=node('summary');
 const fraction=(teamGames+played.length)+'/'+(teamGames*2);
 const multiple=Number.isInteger(factor*100)?Math.round(factor*100)+'%':fraction;
 const shown=number(base)+' × '+multiple+' = '+number(score);
 summary.append(node('span',null,'Played '+played.length+' of '+teamGames),node('strong',null,score==null?'Unranked':shown));
 footer.append(summary);
 if(score==null){
  const absent=weights.filter((_,i)=>parts[i]===null).map(([label])=>label);
  footer.append(node('p',null,'Incomplete categories · '+absent.join(', ')));
 }
 footer.append(node('p',null,'Add the six scores, each capped at its maximum and rounded to a tenth. Half the total counts in full. The other half counts in proportion to games played for this team. Playing every game keeps 100%. Playing half keeps 75%. Calculations use full precision before each category and the final score are rounded.'));
 shell.append(node('div','mvpHint','Tap a category to see the calculation'),grid,math,footer);
 return shell;
}
window.Advanced.breakdown=breakdown;
})();
