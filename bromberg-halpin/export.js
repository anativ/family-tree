// כל נתוני העץ כאובייקט אחד. הכפתור בעמוד מוריד אותו, ו־node export.js כותב אותו ל־data.json.
// יש להריץ את הפקודה אחרי כל שינוי ב־people.js או ב־stories.js.
function exportTree(){
 const BR={B:'ברומברג, קנטור, פינקלשטיין וחרי',R:'רובינשטיין ואורזל',L:'בלומנקופף',S:'שיין, פיזיץ ויפה',H:'חלפין, באומן וגלר',K:'קוקר ונתיב',D:'דיסקין־ינובר, כספי וכהן',G:'סגל ולוי'};
 const link=([title,url])=>url?{title,url}:{title};
 const person=([id,name,branch,sex,birth,death,x])=>{
  const own=FAM.filter(f=>f[0]==id||f[1]==id),up=FAM.find(f=>f[2].includes(id)),parents=up?[up[0],up[1]].filter(Boolean):[];
  const p={id,name,branch:BR[branch],sex:sex=='f'?'female':'male',birth,birthPlace:x.bp,death:death=='H'||death=='?'?'':death,deathPlace:x.dp,
   fate:death=='H'||x.h?'murdered in the Holocaust':death=='?'?'unknown':'',years:x.when,lived:x.lived,inOriginalTree:!!x.o,
   parents:up&&up[4]?[]:parents,unverifiedParents:up&&up[4]?parents:[],spouses:own.map(f=>f[0]==id?f[1]:f[0]).filter(Boolean),children:own.flatMap(f=>f[2]),
   stories:STORY[id]||(x.bio?[x.bio]:[]),unverified:x.guess||[],
   sources:[...(x.src||[]).map(k=>link(SRC[k])),...(MORE[id]||[]).map(link)],
   photos:[...(PHOTO[id]||[]).map(link),...(PIC[id]||[]).map(([file,caption,credit,source])=>({file,caption,credit,source}))]};
  for(const k in p)if(p[k]===undefined||p[k]===''||Array.isArray(p[k])&&!p[k].length)delete p[k];
  return p};
 return{tree:'עץ משפחת ברומברג חלפין',language:'he',note:'השדות unverified ו־unverifiedParents הם השערה לא מבוססת.',people:R.map(person),
  families:FAM.map(([a,b,children,,guess])=>({parents:[a,b].filter(Boolean),children,...(guess?{unverified:true}:{})}))};
}
if(typeof module!='undefined'){
 const fs=require('fs'),path=require('path'),src=['people.js','stories.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');
 const data=new Function(src+'\nreturn('+exportTree+')()')();
 fs.writeFileSync(path.join(__dirname,'data.json'),JSON.stringify(data,null,1)+'\n');
}
