# וְאָהַבְתָ — Jewish Daily Companion

<div dir="rtl">

**וְאָהַבְתָ** היא אפליקציית מנויים (Subscription) בתחום היהדות: זמני היום ההלכתיים, תפילות מלאות בכתב מנוקד, תהילים, שבת וחגים, מצוות ומנהגים, תוכן יומי ותזכורות חכמות — בחוויה פרימיום רגועה, מכבדת ומודרנית.

האפליקציה ממומשת פיקסל־פרפקט לפי עיצוב **Claude Design** המצורף בריפו תחת `design/` (18 מסכי hifi + מפרט טוקנים מלא).

## טכנולוגיות

| תחום | ספרייה |
|---|---|
| פריימוורק | React Native 0.86 · Expo SDK 57 · TypeScript strict |
| ניווט | React Navigation 7 (native-stack + bottom-tabs, TabBar מותאם) |
| State | Zustand + AsyncStorage (persist) |
| שפות | i18next / react-i18next · expo-localization — עברית (ברירת מחדל, RTL מלא) + 20 שפות |
| זמנים הלכתיים | kosher-zmanim (פורט של KosherJava) |
| לוח עברי | @hebcal/core — תאריך עברי, פרשה, שבתות, חגים וצומות |
| התראות | expo-notifications (תזכורות מקומיות מבוססות זמנים אמיתיים) |
| מיקום | expo-location + רשימת ערים מובנית |
| גרפיקה | expo-linear-gradient · react-native-svg (אייקוני קו דק בלבד) |
| פונטים | David Libre · Frank Ruhl Libre · Heebo (@expo-google-fonts) |

## התקנה והרצה

```bash
npm install
npx expo start          # דחוף i / a לסימולטור, או Expo Go בסריקת QR
npm run typecheck       # בדיקת טיפוסים (חייב להישאר נקי)
```

> הערת RTL: בהרצה ראשונה ייתכן שיידרש Reload אחד כדי ש־forceRTL ייכנס לתוקף מלא (התנהגות מוכרת של React Native).

## מבנה הפרויקט

```
design/                  עיצוב המקור (Claude Design) — מפרט + 18 מסכים (2a–2r)
src/
  constants/theme.ts     טוקני עיצוב: צבעים, גרדיאנטים, צללים, טיפוגרפיה
  components/            רכיבים לשימוש חוזר (Screen, Card, PrimaryButton, Toggle,
                         SelectableCard, ProgressDots, Shimmer, GoldGradientText,
                         BrandRow, ScreenHeader, LanguageSuggestSheet, icons/)
  screens/
    SplashScreen.tsx     פתיחה (2a)
    onboarding/          אונבורדינג 4 מסכים (2b–2e) + בחירת מיקום (2l)
    quiz/                שאלון התאמה 4 שלבים (2f–2i)
    auth/                הרשמה והתחברות
    paywall/             Paywall כהה (2j) + השוואת מסלולים (2k)
    main/                בית (2m), זמנים (2n), שבת וחג (2o), תוכן יומי (2p),
                         תזכורות (2q), הגדרות (2r)
    content/             תפילות + קורא תפילה, תהילים + קורא פרקים, מצוות ומנהגים
    profile/             אזור אישי + בחירת שפה
  navigation/            טיפוסי ניווט, TabBar מותאם, נווט ראשי
  stores/                zustand: userStore, subscriptionStore, settingsStore
  services/              zmanim, hebcal, notifications, subscription, location
  hooks/                 usePremiumGate (שער הפרימיום), useZmanim
  i18n/                  i18next + 21 קבצי שפה (he = מקור האמת)
  content/               תוכן סטטי: תפילות מנוקדות, תהילים מלא (150 פרקים),
                         מצוות ומנהגים, תוכן יומי
```

## מודל המנוי (Paywall)

- מסך ה־Paywall נפתח בסוף האונבורדינג וניתן לסגירה ב־X.
- **כל פעולת פרימיום לאחר מכן פותחת את ה־Paywall מחדש** עד להרשמה — דרך `usePremiumGate().gate(...)`.
- חינם: זמני היום בלבד. פרימיום: תזכורות, תוכן יומי, שבת וחגים, תהילים, תפילות.
- מסלולים: שנתי ‎149.90 ₪ (עם 3 ימי ניסיון) · חודשי ‎19.90 ₪.
- התשלומים ממומשים כ־Mock מאחורי ממשק `SubscriptionProvider` — החלפה ל־RevenueCat/StoreKit לא תדרוש שינויי UI.

## שפות

עברית (ברירת מחדל) + אנגלית, ספרדית, צרפתית, גרמנית, איטלקית, פורטוגזית, רוסית, אוקראינית, פולנית, הולנדית, הונגרית, רומנית, טורקית, ערבית, יידיש, יוונית, שוודית, סינית, יפנית, קוריאנית.

בהפעלה ראשונה, אם שפת המכשיר שונה מעברית ונתמכת — עולה מגירת הצעה: "לעבור ל־X" / "להישאר בעברית". החלפת שפה זמינה גם בהגדרות; מעבר RTL⇄LTR מבצע Reload אוטומטי.

## מה ממומש

- ✅ כל 18 מסכי העיצוב (2a–2r) + מסכי תוכן, אזור אישי, הרשמה/התחברות ובחירת שפה
- ✅ זמנים הלכתיים אמיתיים לפי מיקום (kosher-zmanim) + תאריך עברי, פרשה, חגים (hebcal)
- ✅ תוכן מלא: תפילות מנוקדות, ספר תהילים המלא, מצוות ומנהגים, תוכן יומי מתחלף
- ✅ תזכורות מקומיות מבוססות זמנים (שחרית/מנחה/ערבית/נרות/הבדלה/תהילים ועוד)
- ✅ שער פרימיום עקבי בכל האפליקציה + מנוי Mock עם 3 ימי ניסיון
- ✅ 21 שפות + זיהוי שפת מכשיר
- ✅ אנימציות עדינות לפי מפרט העיצוב (float/pulse/spin/shimmer/rise)

## להמשך פיתוח

- 🔲 חיבור ספק תשלומים אמיתי (RevenueCat / StoreKit / Play Billing) — הממשק מוכן ב־`src/services/subscription.ts`
- 🔲 Backend לחשבונות משתמש וסנכרון (כיום auth מקומי/Mock)
- 🔲 Push מרחוק (FCM/APNs) — התשתית המקומית קיימת
- 🔲 מצב תצוגה כהה (ההעדפה נשמרת; הסקין טרם מומש)
- 🔲 אייקונים ומסכי splash ממותגים (כעת נכסי ברירת המחדל של Expo)
- 🔲 סטטיסטיקות אישיות אמיתיות (רצף ימים, פרקים שנקראו) — כעת נתוני דמו באזור האישי
- 🔲 ניהול תוכן דינמי מהשרת — מבני הנתונים ב־`src/content/types.ts` מוכנים לכך
- 🔲 איחודי קוד שנותרו מסקירת העומק: רכיב `GlowSpot` משותף (כיום מוגדר לוקלית ב־11 מסכים), רכיב `RiseIn`/`useRise` משותף (~14 מסכים), רכיב `LockedContent` אחיד למצבי נעילה (5 וריאציות), ואיקוני זריחה/שקיעה לספריית האייקונים
- 🔲 ליטוש פריסת LTR מלא במסכים פנימיים (הרכיבים המשותפים כבר מודעי־כיוון; חלק מהמסכים עדיין מיישרים טקסט פיזית לימין)

</div>

---

**VeAhavta** — a premium Hebrew-first (full RTL) Jewish daily-companion subscription app: halachic day times, complete prayers with nikud, Tehillim, Shabbat & holidays, mitzvot & customs, daily content and smart reminders. Built with Expo SDK 57 / React Native 0.86 / TypeScript, implemented pixel-perfect from the Claude Design handoff in `design/`. See the Hebrew section above for full details.
