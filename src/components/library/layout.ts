// مقاسات ترتيب الكتب والرف. عدّل هنا لو تبي الكتب أكبر أو أصغر
export const BOOK_BOTTOM = -0.452; // ارتفاع قاعدة الكتاب على الرف

export function shelfLayout(aspect: number) {
  const half = aspect * 2.766 * 0.78;                  // نص عرض الرف (78% من الشاشة)
  const fit = Math.min(1, (2 * half - 0.4) / 8.3);     // نصغر الكتب إذا الشاشة ضيقة
  const scale = 0.84 * fit;                            // حجم الكتاب
  return {
    half,
    scale,
    spacing: 1.34 * fit,                               // المسافة بين الكتب
    first: -half + 0.35 * fit + 0.56 * scale,          // مكان أول كتاب من اليسار
  };
}
