// البطاقة اللي تطلع تحت لما تختار كتاب
import type { ThemeConfig } from "../config/siteColors";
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
  return (
    <div
      style={{ backgroundColor: theme.headerBg + "b3", borderColor: theme.border }}
      className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-md border rounded-xl p-4 text-center shadow-2xl backdrop-blur-md z-20"
    >
      <div style={{ color: theme.accent }} className="classic text-xl">{book.title}</div>
      <p style={{ color: theme.muted }} className="text-xs mt-1">
        {book.author} · {book.progress}%
      </p>
      <div className="flex items-center justify-center gap-3 mt-3">
        <button onClick={onRead} style={{ color: theme.accent }} className="glass px-6 py-2.5 text-xs">
          {rtl ? "اقرأ الكتاب" : "READ BOOK"}
        </button>
        <button onClick={onDelete} className="text-xs px-3 py-2 text-red-500">
          {rtl ? "حذف" : "Delete"}
        </button>
        <button onClick={onClose} style={{ color: theme.muted }} className="text-xs px-3 py-2">
          {rtl ? "إغلاق" : "Close"}
        </button>
      </div>
    </div>
  );
}
