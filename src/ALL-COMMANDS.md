# المرجع الشامل
ابحث فيه بـ `Ctrl+F`. ⚠️ = يمسح أشياء، اقرأ قبل ما تضغط Enter.
الأوامر لـ PowerShell (تيرمنال VS Code). بدل الكلمات العربية بأسمائك.

## 1) التنقل والملفات
| أبي | الأمر |
|---|---|
| أدخل المشروع | `cd C:\Projects\my-reader-app` |
| أرجع مجلد | `cd ..` |
| أنا وين؟ | `pwd` |
| وش في المجلد | `dir` |
| مجلد جديد | `mkdir اسم` |
| ملف جديد | `New-Item src\name.ts` |
| أفتح ملف | `code src\app\page.tsx` |
| أفتح المجلد في ويندوز | `explorer .` |
| أنسخ | `Copy-Item من إلى` (للمجلد أضف `-Recurse`) |
| أنقل | `Move-Item من إلى` |
| أغير اسم | `Rename-Item قديم جديد` |
| ⚠️ أحذف ملف | `Remove-Item المسار -Confirm` |
| ⚠️ أحذف مجلد | `Remove-Item المسار -Recurse -Confirm` |
| أدور كلمة في الكود | `Get-ChildItem src -Recurse -File \| Select-String "الكلمة"` |
| أمسح شاشة التيرمنال | `cls` |

## 2) npm (المكتبات والتشغيل)
| أبي | الأمر |
|---|---|
| أنزل كل المكتبات | `npm install` |
| أضيف مكتبة | `npm install اسمها` |
| ⚠️ أشيل مكتبة | `npm uninstall اسمها` |
| أشغل الموقع | `npm run dev` |
| أشغله على منفذ ثاني | `npm run dev -- -p 3001` |
| أفحص قبل النشر | `npm run build` |
| أشغل نسخة البناء | `npm run start` |
| أفحص الأخطاء | `npm run lint` |
| أفحص الأنواع | `npx tsc --noEmit` |
| المكتبات القديمة | `npm outdated` |
| مشاكل الأمان | `npm audit` |
| نسخة Node | `node -v` |
| أوقف أي شي شغال | `Ctrl+C` |

`npm audit fix --force` ⚠️ لا تستخدمه، ممكن يكسر المشروع.

## 3) Git و GitHub
| أبي | الأمر |
|---|---|
| وش تغير | `git status` |
| تفاصيل التغيير | `git diff` |
| أحفظ نسخة | `git add -A` ثم `git commit -m "وصف"` |
| أرفع | `git push` |
| أنزل الجديد | `git pull` |
| سجل النسخ | `git log --oneline` |
| وين يرفع؟ | `git remote -v` |
| الفرع الحالي | `git branch` |
| ⚠️ ألغي تعديلات ملف ما حفظتها | `git restore المسار` |
| أرجع عن نسخة (بنسخة جديدة) | `git revert رقم_النسخة` |
| أنزل مشروع | `git clone الرابط` |

## 4) اختصارات VS Code
| الاختصار | وش يسوي |
|---|---|
| `Ctrl+S` / `Ctrl+Z` / `Ctrl+Y` | حفظ / تراجع / إعادة |
| `Ctrl+P` | فتح ملف باسمه |
| `Ctrl+F` / `Ctrl+H` | بحث / استبدال |
| `Ctrl+Shift+F` | بحث في كل المشروع |
| `Ctrl+G` | روح لرقم سطر |
| `Ctrl+/` | تعليق السطر |
| `Shift+Alt+F` | ترتيب الكود |
| `F2` | تغيير اسم |
| `Ctrl+Shift+M` | قائمة الأخطاء |
| `Ctrl+Shift+P` ثم `Restart TS Server` | إذا علقت الأخطاء |

## 5) أكواد تتكرر
زر:
```tsx
<button onClick={() => alert("هلا")} className="glass px-4 py-2 text-sm">
  اضغطني
</button>
```
رابط خارجي:
```tsx
<a href="https://example.com" target="_blank" rel="noopener noreferrer">رابط</a>
```
صورة (حطها في `public`):
```tsx
<img src="/photo.png" alt="وصف" className="w-40 rounded-xl" />
```
شي يظهر ويختفي (`useState` من react، والملف أوله `"use client";`):
```tsx
const [open, setOpen] = useState(false);
<button onClick={() => setOpen(!open)}>إظهار</button>
{open && <p>ظهرت</p>}
```
حفظ في المتصفح وقراءته:
```ts
localStorage.setItem("key", "value");
const value = localStorage.getItem("key");
```

## 6) كلاسات التنسيق (Tailwind)
| أبي | الكلاس |
|---|---|
| حجم النص | `text-xs` `text-sm` `text-xl` `text-3xl` |
| مسافة داخلية / خارجية | `p-4` `px-4` `py-2` / `m-4` `mt-2` |
| ترتيب بصف | `flex items-center gap-3` |
| توسيط | `flex justify-center items-center` |
| حواف دائرية | `rounded-lg` `rounded-full` |
| شفافية | `opacity-50` |
| للشاشات الكبيرة بس | `md:` قبل الكلاس |

## 7) أخطاء مشهورة
| الخطأ | الحل |
|---|---|
| `Module not found` لمكتبة | `npm install اسمها` |
| `Module not found` لملف | تأكد من المسار والاسم |
| `Cannot find name` | ناقص `import` أو التعريف |
| `'}' expected` | قوس ناقص، شوف السطر المذكور |
| `Port 3000 is in use` | وقف السيرفر القديم بـ `Ctrl+C` |
| التعديل ما يطلع | احفظ، وحدث الصفحة بـ `Ctrl+F5` |
| خربت الدنيا بالكاش | وقف السيرفر ثم ⚠️ `Remove-Item .next -Recurse` |

## ما لقيت اللي تبيه؟
انسخ رسالة الخطأ كاملة وابحث عنها، أو اسأل. لا تشغل أمر من النت ما تعرف وش يسوي.
