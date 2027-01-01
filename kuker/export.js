// נתוני העץ במבנה אחיד להורדה. משמש גם את הכפתור בעמוד וגם את make-public.js, שכותב את data.json
function toData(P,ST,OPEN,SRC){
 const ids=Object.keys(P),src=a=>a.map(k=>({title:SRC[k][0],url:SRC[k][1]||null})),clean=t=>t.replace(/\{\{(.+?)\}\}/g,'השערה לא מבוססת: $1');
 const mates=x=>ids.filter(i=>P[i].w===x);
 // ההורה השני הוא בן הזוג היחיד של ההורה הרשום, או מי שכתוב אצלו ב־mom כשיש יותר מבן זוג אחד.
 // q אצל הילד גובר על שניהם: מזהה ההורה השני, או מחרוזת ריקה כשהוא לא ידוע.
 const parentsOf=k=>{const a=P[k].p,q=P[k].q;return q!==undefined?[a,q].filter(Boolean):a?[a,...(P[a].mom?[P[a].mom]:mates(a).length===1?mates(a):[])]:[]};
 const people=ids.map(k=>{const p=Object.assign({},P[k],P[k].priv),par=parentsOf(k),ch=ids.filter(i=>parentsOf(i).includes(k));
  const o={id:k,name:p.n,sex:p.x||null,living:!!p.live,birth:p.b||null,birthHebrew:p.bh||null,death:p.d||null,deathHebrew:p.dh||null,married:p.m||(p.w&&mates(p.w).length===1&&Object.assign({},P[p.w],P[p.w].priv).m)||null,burial:p.g||null,parents:par,spouses:p.w?[p.w]:mates(k),children:ch,bio:p.t||null,note:p.note||null,unprovenGuess:p.guess||null,stories:ST.filter(s=>s[1].includes(k)).map(s=>s[0]),sources:src(p.src)};
  if(p.img)o.images=p.img.map(([file,caption,credit,source])=>({file,caption,credit,source}));
  return o});
 return {tree:'משפחת קוקר',people,stories:ST.map(s=>({title:s[0],people:s[1],text:s[2].map(clean),sources:src(s[3])})),openQuestions:OPEN.map(o=>({question:o[0],details:clean(o[1])})),sources:src(Object.keys(SRC))}
}
if(typeof module!=='undefined'){
 module.exports=toData;
 if(require.main===module){
  const fs=require('fs'),path=require('path');
  const src=fs.readFileSync(path.join(__dirname,'people.js'),'utf8');
  const {P,ST,OPEN,SRC}=new Function(src+'\nreturn {P,ST,OPEN,SRC}')();
  fs.writeFileSync(path.join(__dirname,'data.json'),JSON.stringify(toData(P,ST,OPEN,SRC),null,1)+'\n');
 }
}
