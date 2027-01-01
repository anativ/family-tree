# עצי המשפחה

אילנות יוחסין אינטראקטיביים בעברית: https://anativ.github.io/family-tree/

כל עץ בתיקייה משלו:

- [`bromberg-halpin/`](bromberg-halpin/): משפחת ברומברג חלפין, https://anativ.github.io/family-tree/bromberg-halpin/
- [`dain-kogan/`](dain-kogan/): משפחת דאין קוגן, https://anativ.github.io/family-tree/dain-kogan/
- [`kuker/`](kuker/): משפחת קוקר, כולל נתיב, https://anativ.github.io/family-tree/kuker/
- [`nativ-halevi/`](nativ-halevi/): נתיב הלוי, https://anativ.github.io/family-tree/nativ-halevi/

קרובי משפחה חיים מופיעים בכל העצים בשמם, בלי תאריכים ובלי עיסוק. מסמכי משפחה פרטיים אינם מתפרסמים כאן.

בעץ נתיב הלוי קרובים חיים מופיעים בשמם, בלי תאריכי לידה. מידע לא מאומת מסומן שם ״השערה לא מבוססת״.

## העץ המאוחד

[`explore/`](explore/) מחבר את ארבעת העצים לעץ אחד, https://anativ.github.io/family-tree/explore/. אפשר לעבור בו מאדם לאדם, לראות את כל המשפחה במפה אחת, ולבדוק איך שני אנשים קשורים.

העמוד קורא את ארבעת קובצי `data.json`, ולכן כל עדכון בהם מופיע בו מיד. אדם שמופיע בכמה עצים צריך שורה ב־`explore/links.js`, אחרת הוא יופיע פעמיים. כשהעצים חלוקים על תאריך, הכרטיס מראה מה כתוב בכל אחד מהם.

## שני ענפים בירושלים

[מחקר קוקר וכספי](jerusalem/) כולל תרשים קרבה, מקורות ממפקדי מונטיפיורי וקישורים לכרטיסי המשפחה. התצלומים נמצאים בתיקייה `bromberg-halpin/img/`.

## מפת הדורות

[`map/`](map/) מראה על מפת העולם מאיפה הגיעו הדורות, באילו דרכים ולאן, https://anativ.github.io/family-tree/map/. אפשר לעבור על הסיפור לפי שנים, לסנן לפי משפחה, ולחפש אדם כדי לראות רק את הדרכים של האבות שלו.

- `map/places.js`: המקומות על המפה, והתחנות של כל אדם. מי שנוסף לעץ מופיע במפה רק אחרי שמוסיפים לו כאן שורה. הסימנים לתאריך משוער ולמקום לא מאומת מוסברים בראש הקובץ
- `map/chapters.js`: הפרקים של ״הסיפור לפי שנים״
- `map/map.js`, `map/map.css`: התצוגה, התנועה והכרטיסים
- `map/world.js`: קווי החוף והגבולות של היום, מתוך Natural Earth. `map/build-world.js` בונה אותו

לאנשים חיים אין שורה ב־`map/places.js`, כי האתר ציבורי. בפרק ״היום״ מופיע רק מספר אחד לכל הארץ.

## שאלות פתוחות

[`questions/`](questions/): שאלות גנאלוגיות שמחכות לתשובה, מחולקות לפי עץ ובתוכו לפי משפחה, https://anativ.github.io/family-tree/questions/.

- `questions/questions.json`: בשדה `trees` סדר העצים, ולכל עץ השדה `ask` שמסביר את מי לשאול. ב־`groups` המשפחות, ולכל אחת `tree` ורשימת שאלות
- שאלה שנענתה מקבלת `"status": "answered"` ושדה `answer`, ועוברת לחלק המקופל בתחתית העמוד

## עדכונים ושינויים בעץ

[`updates/`](updates/): יומן ממצאים מאומתים בעברית, https://anativ.github.io/family-tree/updates/. מעמוד הבית יש קישור בולט ״עדכונים ושינויים בעץ״.

- `updates/updates.json`: רשימת העדכונים. כל סבב חדש מתווסף בראש המערך `updates`
- `updates/index.html`, `updates/updates.css`, `updates/updates.js`: העמוד שקורא את ה־JSON

בכל רשומה: חותמת זמן לפי שעון ישראל, כותרת, תגי ענף, ומה נוסף או עודכן עם קישורי מקורות.

## ממצאי מחקר כלליים

[`findings/`](findings/): מסמכים, תצלומים וקישורים שאינם משויכים לאדם אחד בעץ, https://anativ.github.io/family-tree/findings/. מעמוד הבית יש קישור ״ממצאי מחקר כלליים״.

- `findings/findings.json`: רשימת הממצאים. ממצא חדש מתווסף בראש המערך `findings`
- `findings/index.html`, `findings/findings.css`, `findings/findings.js`: העמוד שקורא את ה־JSON

בכל רשומה: כותרת, תיאור, תמונה אופציונלית, מקור עם קישור, ואיך נמצא (כולל ציטוט).

## סרטונים, מצגות והקלטות

[`hagai/`](hagai/): סרטון ומצגת על השושלת של חגי נתיב, https://anativ.github.io/family-tree/hagai/. האזור ״סרטונים, מצגות והקלטות״ בעמוד הבית מקשר אליהם.

- `hagai/index.html`: העמוד, כולל השקופיות עצמן. ההרחבה לכל שקופית נמצאת בתגית `aside`
- `hagai/slides.css`: עיצוב השקופיות, `hagai/hagai.css` ו־`hagai/hagai.js`: עיצוב העמוד והמעבר בין השקופיות

[`aharon-bromberg/`](aharon-bromberg/): אהרון לייב ברומברג מספר לנכדתו רינת ברומברג את סיפור בריחתו מוורשה, הקלטה ותמליל, https://anativ.github.io/family-tree/aharon-bromberg/. התמליל מתקדם יחד עם השמע, ולחיצה על משפט מנגנת אותו.

- `aharon-bromberg/transcript.txt`: התמליל, עם הזמן של כל משפט בהקלטה. המבנה מוסבר בראש הקובץ
- `aharon-bromberg/build.js`: אחרי שינוי ב־`transcript.txt` מריצים `node aharon-bromberg/build.js`. הוא מעדכן את התמליל ב־`index.html` וכותב מחדש את `transcript.md` ואת `transcript.pdf`. ל־PDF צריך Google Chrome או Chromium
- `aharon-bromberg/index.html`: העמוד. את הקטעים שבין `<!-- build:… -->` ל־`<!-- /build:… -->` כותב `build.js`, ואת השאר עורכים ישירות
- `aharon-bromberg/recording.css` ו־`aharon-bromberg/recording.js`: העיצוב, הנגן והמעקב של התמליל אחרי השמע
- `aharon-bromberg/aharon-bromberg.mp3`: ההקלטה אחרי ניקוי רעשים, בלי השקט שהיה בתחילתה
- `aharon-bromberg/img/poster.jpg`: התמונה של הכרטיס בעמוד הבית ושל הקישור כשמשתפים אותו

השרת `python3 -m http.server` לא תומך בבקשות טווח, ולכן בבדיקה מקומית איתו אי אפשר לקפוץ למקום אחר בהקלטה. ב־GitHub Pages זה עובד.

## שרת MCP

[`mcp/`](mcp/) מאפשר ל־Claude ולכלים דומים לחפש בעצים ישירות: למצוא אדם, לקרוא את הכרטיס שלו, לעבור על אבות וצאצאים, לבדוק איך שני אנשים קשורים ולחפש בשאלות, בעדכונים ובממצאים. השרת קורא בלבד, ומציג רק את מה שכבר מופיע באתר.

**במחשב.** Claude Code מזהה את `.mcp.json` כשפותחים בו את התיקייה, ומבקש אישור להפעיל את השרת. צריך Node 20 ומעלה. החבילות מותקנות לבד בהפעלה הראשונה, ושינוי בקובצי ה־JSON נקלט מיד. אחרי שינוי ב־`explore/links.js` מפעילים את השרת מחדש.

**בטלפון ובאתר claude.ai.** צריך עותק של השרת ברשת. GitHub Pages מגיש רק קבצים, ולכן הוא רץ ב־Cloudflare Workers:

1. ב־Cloudflare בוחרים Workers & Pages, יוצרים יישום מתוך ה־repository הזה בשם `family-tree-mcp`, וקובעים את `mcp` כתיקיית השורש. מאותו רגע כל מיזוג ל־`main` מפרסם גרסה חדשה עם הנתונים המעודכנים. אפשר גם לפרסם מהמחשב: `cd mcp && npm ci && npm run deploy`
2. ב־Claude מוסיפים מחבר מותאם אישית עם הכתובת שהתקבלה ובסופה `/mcp`, בלי התחברות
3. כותבים את הכתובת ב־`data-address` שב־`mcp/index.html`, והוראות החיבור לטלפון יופיעו בעמוד

- `mcp/index.html`, `mcp/page.css`, `mcp/page.js`: עמוד ההסבר, https://anativ.github.io/family-tree/mcp/. מעמוד הבית יש אליו קישור ״חיבור ל־Claude (MCP)״
- `mcp/tools.mjs`: הכלים וההנחיות ל־Claude
- `mcp/archive.mjs`: טעינת הנתונים. האיחוד וחישוב הקרבה מגיעים מ־`explore/family.js`
- `mcp/stdio.mjs`: השרת המקומי, `mcp/worker.mjs`: השרת ברשת
- `mcp/server.test.mjs`: הבדיקות, `cd mcp && npm ci && npm test`

## הקבצים

- `index.html`: עמוד הבית, עם חיפוש בכל העצים וכפתור להורדת כל קובצי `data.json` בקובץ אחד
- `assets/`: העיצוב, החיפוש והניווט המשותפים, גופנים מקומיים עם רישיונות השימוש ואיורי נוף להמחשה
- `explore/links.js`: מי מופיע ביותר מעץ אחד, ומיקום הפנים בתצלומים
- `explore/family.js`: איחוד הנתונים וחישוב הקרבה בין שני אנשים
- `explore/explore.js`, `explore/explore.css`: התצוגה, התנועה והכרטיסים
- `assets/album.js` ו־`assets/album.css` מציגים את התצלום המלא, הקרדיט והמקור בכל ארבעת העצים ובעץ המאוחד.
- `assets/family-view.js`, `assets/family.js` ו-`assets/family.css`: המבנה, הפעולות והעיצוב של ארבעת העצים. בדיקת הקרבה משתמשת בקשרי הורות וזוגיות מאותו עץ בלבד. לחיצה על אדם בעץ המלא מדגישה את הקו הישיר שלו: ההורים והדורות שמעליהם בצבע נחושת, הצאצאים בכחול, ושאר הענפים מתעמעמים.
- `bromberg-halpin/index.html`: ענפי העץ, הסיפורים, המחקר והכרטיסים המורחבים
- `bromberg-halpin/people.js`: האנשים, הקשרים והמיקום בעץ
- `bromberg-halpin/stories.js`: הסיפורים, המקורות והקישורים לתצלומים
- `bromberg-halpin/docs.js`: מיקום כל אדם בצילום העץ המקורי
- `bromberg-halpin/data.json`: כל הנתונים בקובץ אחד, כפי שהם מופיעים בעמוד. אחרי שינוי מריצים `node bromberg-halpin/export.js`
- `bromberg-halpin/img/`: תצלומים ומסמכים מהאוסף המשפחתי ומהארכיונים, רק של קרובים שנפטרו
- `bromberg-halpin/original.jpg`: צילום העץ המקורי
- `dain-kogan/index.html`: העמוד כולו, כולל הנתונים
- `dain-kogan/data.json`: כל הנתונים של העץ, אותו קובץ שכפתור ההורדה בעמוד שומר
- `dain-kogan/*.jpg`: תצלומי המשפחה, מאתר הקשר הרב-דורי
- `kuker/index.html` ו-`kuker/family.js`: עמוד המשפחה, סידור הדורות והקשרים בין בני המשפחה
- `kuker/people.js`: האנשים, הסיפורים, השאלות הפתוחות והמקורות
- `kuker/data.json`: כל הנתונים של העץ בקובץ אחד. `kuker/export.js` בונה אותו
- `nativ-halevi/index.html`: העמוד ומפת המסעות
- `nativ-halevi/img/`: תצלומים של פנינה נתיב ואברהם בוצר ואיור של ירושלים שנוצר בבינה מלאכותית
- `nativ-halevi/data.js`: האנשים, הקשרים, הסיפורים והשאלות הפתוחות

אין שלב בנייה. כדי לראות עץ במחשב, פותחים את `index.html` שלו בדפדפן. צריך לשמור גם את התיקייה `assets/` במקומה.

לעץ המאוחד, לחיפוש ולהורדה של כל העצים יחד צריך שרת HTTP. לבדיקה מקומית מריצים בתיקיית האתר `python3 -m http.server 8000 --bind 127.0.0.1` ופותחים את http://127.0.0.1:8000/ בדפדפן.

תוצאות החיפוש בעמוד הבית מגיעות מקובצי `data.json`. קישור ישיר לכרטיס מסתיים בסולמית ובמזהה האדם באותו עץ, למשל [אוסקר דאין](dain-kogan/index.html#oscar).
