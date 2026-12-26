# עצי המשפחה

אילנות יוחסין אינטראקטיביים בעברית: https://anativ.github.io/family-tree/

כל עץ בתיקייה משלו:

- [`bromberg-halpin/`](bromberg-halpin/): משפחת ברומברג חלפין, https://anativ.github.io/family-tree/bromberg-halpin/
- [`dain-kogan/`](dain-kogan/): משפחת דאין קוגן, https://anativ.github.io/family-tree/dain-kogan/
- [`kuker/`](kuker/): משפחת קוקר, כולל נתיב, https://anativ.github.io/family-tree/kuker/
- [`nativ-halevi/`](nativ-halevi/): נתיב הלוי, https://anativ.github.io/family-tree/nativ-halevi/

קרובי משפחה חיים מופיעים בכל העצים בשמם, בלי תאריכים ובלי עיסוק. מסמכי המקור לא נמצאים כאן.

בעץ נתיב הלוי קרובים חיים מופיעים בשמם, בלי תאריכי לידה. מידע לא מאומת מסומן שם ״השערה לא מבוססת״.

## הקבצים

- `index.html`: עמוד הפתיחה, עם קישור לכל עץ וכפתור שמוריד את `data.json` של כולם כקובץ אחד
- `bromberg-halpin/index.html`: העמוד, העיצוב והלוגיקה
- `bromberg-halpin/people.js`: האנשים, הקשרים והמיקום בעץ
- `bromberg-halpin/stories.js`: הסיפורים, המקורות והקישורים לתצלומים
- `bromberg-halpin/docs.js`: מיקום כל אדם בצילום העץ המקורי
- `bromberg-halpin/data.json`: כל הנתונים בקובץ אחד, כפי שהם מופיעים בעמוד. אחרי שינוי מריצים `node bromberg-halpin/export.js`
- `bromberg-halpin/img/`: תצלומים מהאוסף המשפחתי, רק של קרובים שנפטרו
- `bromberg-halpin/original.jpg`: צילום העץ המקורי
- `dain-kogan/index.html`: העמוד כולו, כולל הנתונים
- `dain-kogan/data.json`: כל הנתונים של העץ, אותו קובץ שכפתור ההורדה בעמוד שומר
- `dain-kogan/*.jpg`: תצלומי המשפחה, מאתר הקשר הרב-דורי
- `kuker/index.html`: העמוד, העיצוב והלוגיקה
- `kuker/people.js`: האנשים, הסיפורים, השאלות הפתוחות והמקורות
- `kuker/data.json`: כל הנתונים של העץ בקובץ אחד. `kuker/export.js` בונה אותו
- `nativ-halevi/index.html`: העמוד, העיצוב והמפה
- `nativ-halevi/data.js`: האנשים, הקשרים, הסיפורים והשאלות הפתוחות

אין שלב בנייה. כדי לראות עץ במחשב, פותחים את `index.html` שלו בדפדפן.
