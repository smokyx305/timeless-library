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
}

export const THEMES: Record<ThemeKey, ThemeConfig> = {
  "light-wood": {
    labelAr: "خشبي",
    labelEn: "Wooden",
    pageBg: "#f0e8da",
    headerBg: "#e8ddc9",
    border: "#c8b290",
    text: "#33241a",
    muted: "#6f5a44",
    accent: "#6b431f",
    btnBg: "#6b431f",
    btnText: "#fbf5ea",
    sceneBg: "#d8c6a6",
    wall: "#d3c09e",
    wood: "#8b5a33",
    trim: "#5d3a1f",
    shadow: "#3a2615",
  },
  "slate-gray": {
    labelAr: "رصاصي داكن",
    labelEn: "Smoky Silver",
    pageBg: "#181a1d",
    headerBg: "#202327",
    border: "#3b4048",
    text: "#e6e8ec",
    muted: "#9fa6b2",
    accent: "#d8c7a3",
    btnBg: "#c4ab7c",
    btnText: "#181a1d",
    sceneBg: "#1d2024",
    wall: "#272b30",
    wood: "#494e56",
    trim: "#9ea4ad",
    shadow: "#0a0b0d",
  },
};
