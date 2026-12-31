// البطاقة اللي تطلع تحت لما تختار كتاب
import type { ThemeConfig } from "../config/themes";
import type { BookItem } from "../types";

export default function BookCard({
  book, theme, rtl, onRead, onDelete, onClose,
}: {
  book: BookItem;
  theme: ThemeConfig;
  rtl: boolean;
  onRead: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const author = /^(مكتبتك|your library)$/i.test(book.author)
    ? rtl ? "مكتبتك" : "Your library"
    : book.author;
  const progress = Math.round(book.progress);
  const title = book.title.replace(/[_-]+/g, " ");

  return (
    <div
      dir={rtl ? "rtl" : "ltr"}
      style={{
        backgroundColor: `color-mix(in srgb, ${theme.headerBg} 92%, transparent)`,
        borderColor: theme.border,
        color: theme.text,
        fontFamily: "'DM Sans', 'Segoe UI', Tahoma, sans-serif",
      }}
      className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-md border rounded-2xl px-6 pt-4 pb-4 text-center shadow-2xl backdrop-blur z-20"
    >
      <button onClick={onClose} aria-label={rtl ? "إغلاق" : "Close"} title={rtl ? "إغلاق" : "Close"}
        style={{ color: theme.muted }}
        className="absolute top-3 end-3 w-8 h-8 grid place-items-center rounded-full hover:bg-white/10">
        <svg width="14" height="14" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div dir="auto" title={title} style={{ color: theme.accent, fontFamily: "'Playfair Display', 'Amiri', serif" }}
        className="text-2xl leading-relaxed px-8 line-clamp-2 break-words">
        {title}
      </div>
      <p style={{ color: theme.muted }} className="text-sm">
        {author}
        {" · "}
        {progress > 0
          ? rtl ? `قرأت ${progress.toLocaleString("ar-EG")}٪` : `${progress}% read`
          : rtl ? "ما بدأت قراءته" : "Not started"}
      </p>
      <div className="h-1 rounded-full mt-2 mx-auto w-48 overflow-hidden" style={{ backgroundColor: theme.border }}>
        <div className="h-full rounded-full" style={{ width: `${progress}%`, backgroundColor: theme.accent }} />
      </div>

      <div className="flex items-center justify-center gap-3 mt-3">
        <button onClick={onRead} style={{ backgroundColor: theme.btnBg, color: theme.btnText }}
          className="rounded-full px-8 py-2 text-sm font-semibold hover:opacity-90">
          {progress > 0 ? (rtl ? "كمّل القراءة" : "Continue reading") : rtl ? "اقرأ الكتاب" : "Read book"}
        </button>
        <button onClick={onDelete} className="rounded-full text-sm px-4 py-2 text-red-400 hover:bg-red-500/10">
          {rtl ? "حذف" : "Delete"}
        </button>
      </div>
      {/* هنا تطلع أزرار نقل الكتاب لرف ثاني */}
      <div id="shelf-move" />
    </div>
  );
}
