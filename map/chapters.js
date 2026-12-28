// הפרקים של ״הסיפור לפי שנים״, לפי הסדר.
// year: השנה שבה הציר נעצר. from: ממתי להבליט מעברים. who: מי זז בפרק הזה. view: המקומות שהמפה מתמקדת בהם.
const CHAPTERS = [
 {year: 1850, from: 1700, view: ['ostrow', 'delatyn', 'yanov', 'kaluszyn', 'warsaw', 'piotrkow'], title: 'השורשים',
  text: 'באמצע המאה ה־19 חיו המשפחות בעיירות של פולין, בלארוס וגליציה: הברומברגים באוסטרוב, משפחת לוי בקאלושין, הקוקרים בדלטין ומשפחת דיסקין ביאנוב.'},
 {year: 1852, from: 1851, who: ['bromberg-halpin/kavs', 'bromberg-halpin/ksst', 'bromberg-halpin/kmyd', 'bromberg-halpin/kssd', 'bromberg-halpin/kyak'],
  view: ['yanov', 'grodno', 'jerusalem'], title: 'הראשונים בירושלים',
  text: 'החזן אברהם שמואל דיסקין עלה מיאנוב לירושלים עם בניו. בנו שמחה שלמה היה לחרש אבן, והגביעים שעשה ניתנו לקיסר פרנץ יוזף.'},
 {year: 1874, from: 1873, who: ['kuker/avz', 'kuker/rachel', 'kuker/israel'], view: ['delatyn', 'jerusalem'], title: 'מדלטין לירושלים',
  text: 'החייט אברהם צבי קוקר עלה עם אשתו רחל ועם בנם ישראל בן השמונה. כשלא הייתה די עבודה, נסע לשנה למצרים וחזר.'},
 {year: 1900, from: 1895, who: ['kuker/hrivka', 'bromberg-halpin/kacs', 'bromberg-halpin/kvtr', 'bromberg-halpin/kels', 'bromberg-halpin/kelk'],
  view: ['odesa', 'jerusalem'], title: 'הילדה משדה החיטה',
  text: 'חיה רבקה סגל עלתה בגיל 12 מעיירה ליד אודסה. כל ימיה התגעגעה לשדות, לפרות ולקרן של הרועה.'},
 {year: 1915, from: 1898, who: ['bromberg-halpin/dan', 'bromberg-halpin/ep', 'bromberg-halpin/nach', 'bromberg-halpin/her', 'bromberg-halpin/nat', 'bromberg-halpin/rozs', 'bromberg-halpin/rabai', 'bromberg-halpin/fz'],
  view: ['ostrow', 'warsaw', 'terespol', 'brest'], title: 'מהעיירה לוורשה',
  text: 'במלחמת העולם הראשונה עברו רבים מהברומברגים מאוסטרוב לוורשה. הענף מטרספול ומבריסק הגיע לשם אחריהם, עם עסקי הקמח.'},
 {year: 1937, from: 1920, who: ['dain-kogan/oscar'], view: ['balti', 'chisinau', 'paris', 'brussels'], title: 'הכינור של אוסקר',
  text: 'אוסקר דאין יצא מבלצי ומקישינב ללמוד כינור בבוקרשט, בבריסל, בפראג ובפריז. במלחמה פונתה התזמורת שלו לקוקנד שבאוזבקיסטן.'},
 {year: 1938, from: 1925, who: ['nativ-halevi/rivka', 'nativ-halevi/asher', 'nativ-halevi/hn', 'nativ-halevi/shifra', 'nativ-halevi/machla', 'nativ-halevi/zila', 'nativ-halevi/pnina', 'nativ-halevi/botzer', 'nativ-halevi/frida', 'nativ-halevi/ybotz'],
  view: ['lukow', 'trieste', 'constanta', 'jerusalem'], title: 'מלוקוב לירושלים',
  text: 'חיים נתן לוי הפליג ב־1932 מטרייסטה ליפו. ב־1935 באה אשתו צילה עם שבעה ילדים, דרך קונסטנצה ובאונייה ״פולוניה״ לחיפה.'},
 {year: 1945, from: 1939, who: ['bromberg-halpin/max', 'nativ-halevi/krivka'], view: ['ostrow', 'warsaw', 'lukow', 'brest', 'piotrkow', 'terespol'], title: 'השואה', lost: true,
  text: 'רבים מבני המשפחה שנשארו בפולין נרצחו, ועל אחרים לא ידוע מה עלה בגורלם. העיגולים בוורשה, בלוקוב ובעיירות מתרוקנים.'},
 {year: 1949, from: 1939, who: ['bromberg-halpin/al', 'bromberg-halpin/sarh', 'bromberg-halpin/avr', 'nativ-halevi/ruchel', 'nativ-halevi/yrosen'],
  view: ['semanovka', 'almaty', 'szczecin', 'holon'], title: 'דרך סיביר',
  text: 'אהרון ושרה ברומברג ברחו לבריסק, הוגלו לסיביר ועברו לקזחסטן. אחרי המלחמה הגיעו לשצ׳צ׳ין, וב־1949 נחתו בלוד עם בנם אברהם.'},
 {year: 1960, from: 1908, who: ['bromberg-halpin/ray', 'bromberg-halpin/nucr', 'bromberg-halpin/jack', 'bromberg-halpin/felk', 'bromberg-halpin/hel', 'bromberg-halpin/norb', 'bromberg-halpin/sor', 'kuker/shlomo', 'kuker/hdina', 'kuker/asher', 'kuker/moshey', 'bromberg-halpin/will'],
  view: ['usa', 'australia', 'england', 'jerusalem'], title: 'מעבר לים',
  text: 'ענפים אחרים הגיעו לארצות הברית, לאוסטרליה, לאיטליה ולאנגליה. ריי קנטור, שמשפחתו נספתה, בנה את חייו בסינסינטי.'},
 {year: 2026, from: 2026, who: [], view: ['warsaw', 'odesa', 'trieste', 'jerusalem'], title: 'היום', today: true, text: ''},
];

// שמות המדינות על המפה: קו רוחב, קו אורך, ומאיזה זום להראות
const LANDS = [
 ['פולין', 51.4, 18.2, 0], ['בלארוס', 53.6, 28.6, 0], ['אוקראינה', 49.2, 33.5, 0], ['רוסיה', 58, 45, 0], ['גרמניה', 51.2, 9.8, 0], ['צרפת', 46.6, 2.4, 0],
 ['איטליה', 43.3, 11.8, 3], ['רומניה', 45.9, 24.6, 3], ['אוסטריה', 47.2, 14.8, 4], ['צ׳כיה', 49.6, 15.2, 5], ['הונגריה', 47, 19.3, 5], ['מולדובה', 47.5, 28.5, 9],
 ['ליטא', 55.4, 23.9, 5], ['טורקיה', 39, 34, 0], ['יוון', 39.4, 22, 4], ['מצרים', 27.5, 29.5, 0], ['ירדן', 31.2, 36.6, 14], ['לבנון', 33.9, 35.9, 18], ['סוריה', 35, 38.4, 4],
 ['קפריסין', 35.05, 33.2, 12], ['ספרד', 40.2, -3.6, 0], ['אנגליה', 52.8, -1.4, 3], ['שוודיה', 61, 15, 0], ['ערב הסעודית', 25, 44, 0], ['עיראק', 33, 43.5, 4],
 ['קזחסטן', 48, 67, 0], ['אוזבקיסטן', 42, 63.5, 2], ['סיביר', 61, 95, 0], ['ארצות הברית', 41.5, -101, 0], ['קנדה', 57, -106, 0], ['אוסטרליה', -23, 134, 0], ['ברזיל', -10, -52, 0], ['הודו', 22, 79, 0], ['סין', 35, 103, 0],
];
