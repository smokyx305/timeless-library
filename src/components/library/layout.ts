// مقاسات ترتيب الكتب والرف. عدّل هنا لو تبي الكتب أكبر أو أصغر
export const BOOK_BOTTOM = -0.452; // ارتفاع قاعدة الكتاب على الرف

export function shelfLayout(aspect: number, count = 0) {
  const half = aspect * 2.766 * 0.78;                  // نص عرض الرف (78% من الشاشة)
  const fit = Math.min(1, (2 * half - 0.4) / 8.3);     // نصغر الكتب إذا الشاشة ضيقة
  const base = 0.84 * fit;                             // حجم الكتاب العادي

  // إذا الأغلفة ما تكفيها مساحة الرف، نوقف الكتب على كعوبها
  const spines = count > 1 && (count - 1) * 1.34 * fit + 1.12 * base + 0.7 * fit > 2 * half;

  if (!spines) {
    return {
      half,
      spines,
      scale: base,
      spacing: 1.34 * fit,                             // المسافة بين الكتب
      first: -half + 0.35 * fit + 0.56 * base,         // مكان أول كتاب من اليسار
    };
  }

  const spacing = Math.min(0.5 * base, (2 * half - 0.7 * fit) / count);
  return {
    half,
    spines,
    scale: Math.min(base, spacing / 0.5),              // إذا كثروا مرة يصغرون
    spacing,
    first: -half + 0.35 * fit + spacing / 2,
  };
}