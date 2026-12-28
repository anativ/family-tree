// בונה את קובץ הנתונים להורדה: אנשים, קשרים, סיפורים ומקורות
const exportData=D=>{
 const text=o=>o&&o.priv&&typeof o.priv=='string'?o.priv:o,src=s=>s.split(' ').map(k=>({name:D.sources[k][0],...(D.sources[k][1]&&{url:D.sources[k][1]})}));
 const people=Object.entries(D.people).map(([id,p])=>{const v=p.priv||{},up=D.families.find(f=>f[1].includes(id)),mine=D.families.filter(f=>f[0].includes(id));
  return{id,name:p.n,gender:p.f?'f':'m',...(p.y&&{label:p.y}),generation:p.r,about:v.bio||p.bio,facts:[...(p.facts||[]),...(v.facts||[])].map(([name,value])=>({name,value})),unverified:p.guess||[],photos:[...(p.pics||[]),...(v.pics||[])].map(([file,caption,credit,source,license])=>({file,caption,credit,source,license})),parents:up?up[0]:[],spouses:mine.flatMap(f=>f[0]).filter(x=>x!=id),children:mine.flatMap(f=>f[1]),stories:D.stories.flatMap((s,i)=>s.p.includes(id)?['s'+(i+1)]:[]),links:(p.links||[]).map(([name,url])=>({name,url})),sources:src(p.s)}});
 return{tree:'נתיב הלוי',language:'he',unverifiedLabel:'השערה לא מבוססת',people,families:D.families.map(([parents,children])=>({parents,children})),stories:D.stories.map((s,i)=>({id:'s'+(i+1),chapter:s.g,title:s.t,people:s.p,text:s.h.map(text),sources:src(s.s)})),openQuestions:D.open.map(([question,detail])=>({question,detail})),sources:Object.entries(D.sources).map(([id,[name,url]])=>({id,name,...(url&&{url})}))}};
if(typeof module!='undefined'){
 module.exports=exportData;
 if(require.main===module){
  const fs=require('fs'),path=require('path');
  const src=fs.readFileSync(path.join(__dirname,'data.js'),'utf8');
  const data=new Function('exportData',src+'\nreturn exportData(DATA)')(exportData);
  fs.writeFileSync(path.join(__dirname,'data.json'),JSON.stringify(data,null,1)+'\n');
 }
}
