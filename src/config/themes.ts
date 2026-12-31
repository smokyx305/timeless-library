// ألوان الموقع: أي تغيير في الثيمات يكون هنا

export type ThemeKey = "slate-gray" | "light-wood";

export interface ThemeConfig {
  labelAr: string;  // الاسم بالعربي
  labelEn: string;  // الاسم بالإنجليزي
  pageBg: string;   // خلفية الموقع
  headerBg: string; // خلفية الشريط العلوي
  border: string;   // لون الحدود
  text: string;     // لون الكتابة
  muted: string;    // الكتابة الباهتة
  accent: string;   // لون الشعار والعناوين
  btnBg: string;    // خلفية الأزرار
  btnText: string;  // كتابة الأزرار
  sceneBg: string;  // خلفية المكتبة
  wall: string;     // الجدار خلف الكتب
  wood: string;     // خشب الرف
  trim: string;     // حافة الرف
  shadow: string;   // الظل
  glow: string;     // الإضاءة الدافية حول الرف
  stone: boolean;   // رف حجري فاتح بدل الخشب
}

export const THEMES: Record<ThemeKey, ThemeConfig> = {
  "light-wood": {
    labelAr: "أبيض",
    labelEn: "White",
    pageBg: "#f2efe8",
    headerBg: "#f5f2ec",
    border: "#d9d4ca",
    text: "#1f1f1e",
    muted: "#55565a",
    accent: "#1c2230",
    btnBg: "#1c2230",
    btnText: "#ffffff",
    sceneBg: "#e9e5dc",
    wall: "#e9e5dc",
    wood: "#30302f",
    trim: "#222221",
    shadow: "#6b655a",
    glow: "#ffffff",
    stone: false,
  },
  "slate-gray": {
    labelAr: "أسود",
    labelEn: "Black",
    pageBg: "#141414",
     headerBg: "#161616",
    border: "#3a3a39",
    text: "#e8e8e6",
    muted: "#a6a7aa",
    accent: "#e6e8ec",
    btnBg: "#e6e8ec",
    btnText: "#1a1a19",
     sceneBg: "#131313",
    wall: "#131313",
    wood: "#141414",
       trim: "#2a2a2a",
    shadow: "#000000",
    glow: "#000000",
    stone: false,
  },
};