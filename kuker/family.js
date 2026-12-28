{
  const file = toData(P,ST,OPEN,SRC);
  const people = {}, families = [];
  const data = Object.fromEntries(file.people.map(p=>[p.id,p]));
  const months = 'ינואר פברואר מרץ אפריל מאי יוני יולי אוגוסט ספטמבר אוקטובר נובמבר דצמבר'.split(' ');
  const date = value => {
    const [year,month,day] = value.split('-');
    return day ? `${+day} ב${months[month-1]} ${year}` : value;
  };
  const text = value => (value||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
    .replace(/\{\{(.+?)\}\}/g,'<mark><strong>השערה לא מבוססת</strong> $1</mark>');
  const stories = ST.map(([t,p,paragraphs,s])=>({t,p,h:paragraphs.map(text),s}));
  for (const p of file.people) {
    const facts = [];
    if (p.birth) facts.push(['לידה',[date(p.birth),text(p.birthHebrew)].filter(Boolean).join('<br>')]);
    if (p.death) facts.push(['פטירה',[date(p.death),text(p.deathHebrew)].filter(Boolean).join('<br>')]);
    if (p.married) facts.push(['נישואין',date(p.married)]);
    if (p.burial) facts.push(['קבורה',text(p.burial)]);
    const b = p.birth?.slice(0,4), d = p.death?.slice(0,4), f = p.sex==='f';
    const y = b&&d ? b+'–'+d : d ? (f?'נפטרה ':'נפטר ')+d : b ? (f?'נולדה ':'נולד ')+b : '';
    const s = [...new Set([...P[p.id].src,...stories.filter(st=>st.p.includes(p.id)).flatMap(st=>st.s)])];
    people[p.id] = {n:text(p.name),short:text(P[p.id].y),neutral:!p.sex,f,y,bio:text(p.bio),note:text(p.note),
      guess:p.unprovenGuess?[text(p.unprovenGuess)]:null,facts,s,pics:p.images?.map(i=>[i.file,text(i.caption),i.credit,i.source])};
  }

  // Reserve one horizontal interval for each branch. The report lists a child under
  // one parent and can identify the other parent separately.
  function branch(id,r,start) {
    const {spouses,children} = data[id];
    const row = spouses.length===2 ? [spouses[0],id,spouses[1]] : [id,...spouses];
    const known = children.length ? data[children[0]].parents : [];
    const partner = known.find(k=>k!==id);
    if (children.length && !partner) families.push([[id],children]);
    for (const spouse of spouses) {
      families.push([[id,spouse],spouse===partner?children:[]]);
    }
    const size = row.length;
    let end = start;
    for (const child of children) end = branch(child,r+1,end);
    const width = Math.max(end-start,size);
    const origin = start+(width-size)/2;
    row.forEach((key,index)=>Object.assign(people[key],{r,x:origin+index}));
    return start+width;
  }
  branch('moshe',0,0);
  // The main branch already contains the spouses. Add their parents above them.
  function ancestors(id, offset = 0) {
    const parents = data[id].parents;
    const kids = data[parents[0]].children;
    const {x,r} = people[id];
    parents.forEach((key,i)=>Object.assign(people[key],{x:x+offset+i,r:r-1}));
    kids.filter(key=>key!==id).forEach((key,i)=>Object.assign(people[key],{x:x+2+i,r}));
    families.push([parents,kids]);
  }
  ancestors('rachel',.5);
  ancestors('hanarachel');
  ancestors('breina');
  ancestors('simdisk',1);
  ancestors('abdisk');
  ancestors('hrivka',-1);
  ancestors('vitaseg');
  ancestors('ahseg',-1);
  ancestors('yehudaseg');
  ancestors('sarahseg');
  ancestors('eliyahuseganc');
  ancestors('gitelkramer');
  FamilyTree({people,families,stories,sources:SRC,open:OPEN.map(([title,value])=>[title,text(value)])},{
    first:'israel', file, filename:'kuker-family-tree.json', storyMarks:true,
    branches:[['avz','אברהם צבי ורחל'],['israel','ישראל קוקר'],['shlomo','שלמה קוקר'],['shimon','שמעון חיים קוקר'],
      ['hd','חיים דן קוקר'],['simdisk','דיסקין ויאניווער'],['vitaseg','משפחת סגל'],['azn','נתיב'],['hedvar','רמון'],['gadi','נוה'],['ora','רואה'],['bilha','בן־דוד'],['shulamit','שלייפר']],
    links:[['stories','סיפורים','book'],['open-questions','שאלות פתוחות','layers'],['sources','מקורות','link']],
    key:'<div><svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-book"/></svg>סיפור משפחתי</div>',
    searchHint:id=>people[id].y || (data[id].parents.length?'הורה: '+people[data[id].parents[0]].n:'')
  });
}
