# دليل ملفات المشروع (برا مجلد src)

## المجلدات

| المجلد | وش فايدته | تعدله؟ | ينحذف؟ |
|---|---|---|---|
| `.next` | ينشئه Next.js وقت `npm run dev` و `npm run build` (ملفات البناء والكاش) | لا | إيه، بعد ما توقف السيرفر. يرجع من نفسه |
| `node_modules` | المكتبات المنزلة (React و Three وغيرها) | لا | إيه، ويرجع بأمر `npm install` |
| `public` | صور وملفات يوصلها المتصفح مباشرة | تقدر تضيف فيه | لا تحذف المجلد |
| `src` | كود موقعك، وشغلك كله هنا | إيه | لا |

## اللي داخل `.next` (كلها تلقائية، لا تلمسها)

`build` و `cache` و `dev` و `diagnostics` و `server` و `static` و `types`،
وملفات `manifest` و `trace` و `BUILD_ID` و `turbopack` و `required-server-files`.

## اللي داخل `public`

`file.svg` و `globe.svg` و `next.svg` و `vercel.svg` و `window.svg`

أيقونات تجي جاهزة مع مشروع Next.js الجديد. قبل ما تحذف أي وحدة، اضغط
`Ctrl+Shift+F` وابحث عن اسمها. إذا ما طلعت في كود `src` فتقدر تحذفها.

## الملفات التسعة

| الملف | وش فايدته | تعدله؟ |
|---|---|---|
| `.gitignore` | وش ما يترفع على GitHub (مثل `node_modules` و `.next`) | نادرًا |
| `AGENTS.md` | تعليمات لأدوات الذكاء الاصطناعي | اختياري |
| `eslint.config.mjs` | قواعد فحص الكود | لا |
| `next-env.d.ts` | ينشئه Next.js لحاله | لا |
| `next.config.ts` | إعدادات Next.js | بس إذا تعرف وش تغير |
| `package.json` | أسماء المكتبات وأوامر `npm` | يتغير مع `npm install` |
| `package-lock.json` | يثبت نسخ المكتبات بالضبط | لا |
| `README.md` | صفحة تعريف المشروع في GitHub | إيه، براحتك |
| `tsconfig.json` | إعدادات TypeScript واختصار `@/` | لا |

## الأوامر

| الأمر | وش يسوي |
|---|---|
| `npm install` | ينزل المكتبات |
| `npm run dev` | يشغل الموقع على جهازك (localhost) |
| `npm run build` | يفحص إن المشروع جاهز للنشر |
| `Ctrl+C` | يوقف السيرفر |

## تحذيرات التيرمنال الصفراء

`THREE.Clock` و `PCFSoftShadowMap`: تنبيهات من مكتبة الرسم ثلاثي الأبعاد
إن فيه أشياء قديمة. الموقع يشتغل معها.
