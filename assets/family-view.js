// Each archive supplies its own records and articles. All four use these controls.
function familyView(icon) {
  document.querySelector('#family').insertAdjacentHTML('beforebegin',`<svg aria-hidden="true" width="0" height="0" style="position:absolute">
  <defs>
    <g id="i-users"><circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1.5c0-6.4 14-6.4 14 0V20M16 5a3.4 3.4 0 0 1 0 6.4m2 3.1q4 1 4 4V20"/></g>
    <g id="i-tree"><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 7v4m-7 5v-5h14v5"/></g>
    <g id="i-book"><path d="M12 6C9 4 5.5 4 2 5v14c3.5-1 7-1 10 1 3-2 6.5-2 10-1V5c-3.5-1-7-1-10 1Zm0 0v14"/></g>
    <g id="i-pin"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></g>
    <g id="i-layers"><path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/></g>
    <g id="i-find"><circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5.5 5.5"/></g>
    <g id="i-locate"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/></g>
    <path id="i-reset" d="M3 10a9 9 0 1 1 2.2 8M3 4v6h6"/>
    <path id="i-down" d="m6 9 6 6 6-6"/>
    <path id="i-left" d="M20 12H4m7-7-7 7 7 7"/>
    <path id="i-right" d="M4 12h16m-7-7 7 7-7 7"/>
    <path id="i-full" d="M9 3H3v6m0-6 7 7m5 11h6v-6m0 6-7-7"/>
    <path id="i-reduce" d="M3 9h6V3m0 6L2 2m19 13h-6v6m0-6 7 7"/>
    <path id="i-x" d="m6 6 12 12M6 18 18 6"/>
    <path id="i-link" d="m9 15 6-6m-3 8-3 3a4.95 4.95 0 0 1-7-7l4-4a5 5 0 0 1 6-1m0-1 3-3a4.95 4.95 0 0 1 7 7l-4 4a5 5 0 0 1-6 1"/>
    <g id="i-calendar"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7 14h2m4 0h2m-8 3h2"/></g>
    <path id="i-ship" d="m4 18-2-6 10-3 10 3-2 6M6 11V5h12v6M10 5V2h4v3M12 9v8M2 21q2-2 5 0 2 1 5-1 3 2 5 1 3-2 5 0"/>
    <path id="i-heart" d="M12 21 3.6 12.4C-1.5 6.7 6.3-.8 12 6c5.7-6.8 13.5.7 8.4 6.4Z" fill="currentColor" stroke="none"/>
    <g id="i-person"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2c0-7.5 16-7.5 16 0v2"/></g>
    <g id="i-photo"><rect x="2" y="5" width="20" height="16" rx="2"/><circle cx="12" cy="13" r="4"/><path d="m7 5 2-3h6l2 3"/></g>
    <path id="i-branch" d="M6 2v16m4-6c6 0 8-3 8-6M3 20a3 3 0 1 1 6 0 3 3 0 1 1-6 0M15 4a3 3 0 1 1 6 0 3 3 0 1 1-6 0"/>
    <symbol id="cameo-m" viewBox="0 0 64 64">
      <path fill="currentColor" d="M6 66c1-7 5-9 10-12l7-4 3-8-6-1c-2 0-3-1-2.5-4l-1-2 .6-1.6-1.3-.6.2-2.2-3-.8c-1-.3-1.1-1.2-.4-2l4.8-6c-.8-3-.2-5 1.4-8-2.5 0-3.8-2.2-3.8-5.6 2.8 1.6 5.6-2.6 10-3.5C35 2 39 6 41 8c6 0 9 6 8 13-1 8-8 13-7 19l2 4 3 1c6 6 14 8 16 21Z"/>
      <path fill="var(--avatar-bg)" d="m23 49 1-4 4 6 13-9 2 3-12 15-3-7-3 8-1-8Z"/>
    </symbol>
    <symbol id="cameo-f" viewBox="0 0 64 64">
      <path fill="currentColor" d="M4 65c0-7 9-10 15-15 3-3 5-7 4-13-8 5-17 0-16-8 0-4 2-7 6-8-1-9 7-16 17-16s16 4 18 11l1 6-1 2 4 6c.6.8.3 1.8-1 2l-2.7.5.4 2.1-1.4 1.2 1 1-1.2 2c.2 2.9-1.1 4.2-3.2 4.2l-6-.3c-1 3 .6 7.5 3.4 9 7 3 11 5 14 13Z"/>
      <path fill="var(--avatar-bg)" d="M21 48c5 5 15 8 21 4-5 8-18 3-22-2Zm-6-23c7-6 16-5 22-13-3 9-14 8-22 13Z"/>
    </symbol>
  </defs>
</svg>
`);
  const banner = document.querySelector('#family');
  banner.removeAttribute('id');
  banner.insertAdjacentHTML('beforebegin',`<div class="workspace" id="family">
    <div class="board">
      <div class="controls">
        <div class="finder">
          <svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-find"/></svg>
          <input id="find" type="search" autocomplete="off" aria-label="חיפוש אדם בעץ" placeholder="חיפוש שם…" aria-controls="hits" enterkeyhint="search">
          <div id="hits" hidden></div>
        </div>
        <label class="branches">
          <svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-branch"/></svg>
          <select id="jump" aria-label="מעבר לענף">
            <option value="">מעבר לענף</option>
          </select>
          <svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-down"/></svg>
        </label>
        <div class="modes" role="group" aria-label="תצוגת העץ">
          <button id="close-kin" aria-pressed="true"><svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-users"/></svg>משפחה קרובה</button>
          <button id="all-kin" aria-pressed="false"><svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-tree"/></svg>עץ מלא</button>
        </div>
        <div class="tree-actions">
          <button type="button" class="tool previous" aria-label="חזרה לאדם הקודם" title="חזרה לאדם הקודם" disabled><svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-right"/></svg></button>
          <button type="button" class="tool next" aria-label="מעבר לאדם הבא" title="מעבר לאדם הבא" disabled><svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-left"/></svg></button>
          <button id="connection" aria-label="בדיקת קרבה" title="בחירת שני אנשים להצגת הקשר ביניהם">${icon('users')}<span>בדיקת קרבה</span></button>
          <button type="button" id="reset" title="חזרה להתחלה" aria-label="חזרה להתחלה"><svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-reset"/></svg><span>חזרה להתחלה</span></button>
        </div>
        <button class="expand tool" aria-label="מסך מלא" title="מסך מלא"><svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-full"/></svg></button>
      </div>
      <div class="diagram">
        <div id="near"><div id="kin" role="group" aria-label="משפחה קרובה"></div></div>
        <div id="overview" hidden>
          <div id="wrap"><div id="tree"></div></div>
          <button id="locate" hidden>${icon('locate')}<span></span></button>
          <div class="locator">
            <button id="preview"></button>
            <div id="navigator" role="group" aria-label="מיקום בעץ" title="גררו או לחצו כדי לעבור לאזור אחר בעץ">
              <svg aria-hidden="true" preserveAspectRatio="none"></svg>
              <input type="range" id="seek" min="0" step="1" value="0" dir="ltr" aria-label="ניווט בעץ באמצעות גרירה או מקשי החצים">
            </div>
            <div class="key"></div>
            <div class="zoom">
              <button aria-label="הגדלה">+</button>
              <button aria-label="הקטנה">−</button>
              <button id="fit" title="הצגת כל הענף" aria-label="הצגת כל הענף"><svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v16M21 4v16M6 12h12M9 9l-3 3 3 3m6-6 3 3-3 3"/></svg></button>
              <button title="מיקוד באדם שנבחר בגודל מקורי" aria-label="100% · מיקוד באדם שנבחר בגודל מקורי">100%</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="inspector" hidden>
      <button class="close-profile tool" title="סגירת הכרטיס" aria-label="סגירת הכרטיס">${icon('x')}</button>
      <aside id="card" aria-label="פרטי האדם"></aside>
    </div>
  </div>

<dialog class="expanded" aria-label="עץ המשפחה"></dialog>
<dialog class="sheet" aria-label="פרטי האדם"><form method="dialog" class="profile-actions"><button autofocus>סגירה</button></form></dialog>
<dialog id="album" aria-label="תצלום מהאלבום המשפחתי"><form method="dialog" class="profile-actions"><button autofocus>סגירה</button></form><figure></figure></dialog>
<dialog id="path" aria-labelledby="path-title">
  <form method="dialog" class="profile-actions"><button autofocus>סגירה</button></form>
  <div class="path-body">
    <h2 id="path-title">איך אנחנו קשורים?</h2>
    <label>מי אתם בעץ?<select id="me"></select></label>
    <label>למי לבדוק קרבה?<select id="other"></select></label>
    <div id="steps" aria-live="polite"></div>
  </div>
</dialog>
`);
}
