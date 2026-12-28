// אנשים שמופיעים ביותר מעץ אחד. כל שורה היא אדם אחד: תיקיית העץ, לוכסן ומזהה האדם ב־data.json שלה.
// הרישום הראשון בשורה קובע את השם המוצג ואת צבע המשפחה.
const SAME = [
 // הדור שמחבר את ארבעת העצים
 ['kuker/hagi', 'bromberg-halpin/hag', 'nativ-halevi/hagai'],
 ['bromberg-halpin/zah', 'kuker/zahava', 'nativ-halevi/zehava'],
 ['kuker/yoav', 'bromberg-halpin/yoav', 'nativ-halevi/yoav'],
 ['kuker/yael', 'bromberg-halpin/yael', 'nativ-halevi/yael'],
 ['kuker/uri', 'bromberg-halpin/uri', 'nativ-halevi/uri'],
 ['kuker/tamar', 'bromberg-halpin/tam', 'nativ-halevi/tamar'],
 ['kuker/alon', 'bromberg-halpin/alon', 'nativ-halevi/alon', 'dain-kogan/alon'],
 ['dain-kogan/dina', 'bromberg-halpin/dina', 'nativ-halevi/dina', 'kuker/dina'],
 ['kuker/nevo', 'dain-kogan/nevo'],
 ['kuker/lavi', 'dain-kogan/lavi'],
 ['kuker/shaili', 'dain-kogan/shai'],
 // נתיב ולוי
 ['kuker/azn', 'bromberg-halpin/kna', 'nativ-halevi/azvi'],
 ['nativ-halevi/pnina', 'bromberg-halpin/kpn', 'kuker/pnina'],
 ['nativ-halevi/hn', 'bromberg-halpin/kcnl'],
 ['nativ-halevi/zila', 'bromberg-halpin/ktzl'],
 ['kuker/hedvab', 'nativ-halevi/hedva'],
 ['kuker/zvib', 'nativ-halevi/zvib'],
 ['kuker/itzik', 'nativ-halevi/itzik'],
 ['kuker/liora', 'nativ-halevi/liora'],
 // קוקר
 ['kuker/avz', 'bromberg-halpin/kavh'],
 ['kuker/rachel', 'bromberg-halpin/krck'],
 ['kuker/israel', 'bromberg-halpin/kysr'],
 ['kuker/shimon', 'bromberg-halpin/kcsk'],
 ['kuker/shlomo', 'bromberg-halpin/kshk', 'nativ-halevi/fatherCnd'],
 ['kuker/breina', 'bromberg-halpin/kbrk', 'nativ-halevi/motherCnd'],
 ['kuker/hd', 'bromberg-halpin/kcnd', 'nativ-halevi/cnd'],
 ['kuker/hrivka', 'bromberg-halpin/kcrv', 'nativ-halevi/crv'],
 ['kuker/sara', 'bromberg-halpin/ksra'],
 ['kuker/yosef', 'bromberg-halpin/kysk'],
 ['kuker/aharon', 'bromberg-halpin/kahn'],
 ['kuker/moshen', 'bromberg-halpin/kmsn'],
 ['kuker/frida', 'bromberg-halpin/kfra'],
 ['kuker/bilha', 'bromberg-halpin/kblh'],
 ['kuker/shulamit', 'bromberg-halpin/kshl'],
 // דיסקין וסגל
 ['bromberg-halpin/kavs', 'kuker/abdisk'],
 ['bromberg-halpin/ksst', 'kuker/saradisk'],
 ['bromberg-halpin/kmyd', 'kuker/mosdisk'],
 ['bromberg-halpin/kssd', 'kuker/simdisk'],
 ['bromberg-halpin/kyak', 'kuker/yaakovdisk'],
 ['bromberg-halpin/kyyd', 'kuker/yitzhakyaakov'],
 ['bromberg-halpin/kalt', 'kuker/alterdisk'],
 ['bromberg-halpin/kcdn', 'kuker/dinadisk'],
 ['bromberg-halpin/kyss', 'kuker/yosefseg'],
 ['bromberg-halpin/kacs', 'kuker/ahseg', 'nativ-halevi/fatherCrv'],
 ['bromberg-halpin/kelk', 'kuker/elkazlot'],
 ['bromberg-halpin/kvtr', 'kuker/vitaseg', 'nativ-halevi/motherCrv'],
];

// הזוג שבו נפגשות המשפחות. הצאצאים מקבלים צבע משלהם.
const JOINT = 'kuker/hagi';

// הפנים בתוך התצלומים: קובץ, מרכז הפנים באחוזים, והגדלה ביחס לרוחב התצלום.
const FACES = {
 'bromberg-halpin/rabai': ['bromberg-halpin/img/rabbi-bromberg-tidhar-5152.png', 52, 55, 2.34],
 'bromberg-halpin/fz': ['bromberg-halpin/img/feiga-yakov.jpg', 23, 32, 3.32],
 'bromberg-halpin/jak': ['bromberg-halpin/img/feiga-yakov.jpg', 66, 22, 3.23],
 'bromberg-halpin/ep': ['bromberg-halpin/img/esther-perel.jpg', 50, 49, 1],
 'bromberg-halpin/nach': ['bromberg-halpin/img/nachman.jpg', 45, 41, 1.28],
 'kuker/israel': ['kuker/israel-kuker.png', 50, 52, 1],
 'nativ-halevi/botzer': ['nativ-halevi/img/Avraham_Bozer.jpg', 55, 43, 1.2],
 'bromberg-halpin/ay': ['bromberg-halpin/img/m04.jpg', 47, 25, 1.7],
 'bromberg-halpin/zl': ['bromberg-halpin/img/m03.jpg', 53, 27, 1.7],
 'bromberg-halpin/al': ['bromberg-halpin/img/m06.jpg', 49, 38, 1.4],
 'bromberg-halpin/sarh': ['bromberg-halpin/img/m05.jpg', 52, 37, 1.8],
 'bromberg-halpin/avr': ['bromberg-halpin/img/m24.jpg', 48, 31, 1.5],
 'bromberg-halpin/fela': ['bromberg-halpin/img/m02.jpg', 61, 35, 2],
 'bromberg-halpin/gut': ['bromberg-halpin/img/m01.jpg', 62, 55, 5],
 'bromberg-halpin/edk': ['bromberg-halpin/img/m01.jpg', 35, 47, 5],
 'dain-kogan/oscar': ['dain-kogan/oscar.jpg', 55, 40, 1.1],
 'nativ-halevi/pnina': ['nativ-halevi/img/pnina.jpg', 40, 28, 2],
};
