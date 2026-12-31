// نافذة البحث عن كتاب
import { useState } from "react";
import type { ThemeConfig } from "../config/siteColors";
import { normalize } from "../lib/bookStorage";
import type { BookItem } from "../types";

export default function SearchWindow({
  books, theme, rtl, onPick, onClose,
}: {
  books: BookItem[];
  theme: ThemeConfig;
  rtl: boolean;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const results = query.trim()
    ? books.filter((b) => normalize(`${b.title} ${b.author}`).includes(normalize(query.trim())))
    : books;

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-start justify-center p-4 pt-24" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: theme.headerBg, borderColor: theme.border, color: theme.text }}
        className="w-full max-w-lg max-h-[70vh] flex flex-col rounded-2xl border p-4 shadow-2xl"
      >
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={rtl ? "ابحث عن كتاب في مكتبتك" : "Search your library"}
          className="w-full rounded-lg p-3 bg-white text-black"
        />
        <div className="overflow-y-auto mt-3">
          {results.slice(0, 50).map((b) => (
            <button
              key={b.id}
              onClick={() => onPick(b.id)}
              style={{ borderColor: theme.border }}
              className="w-full text-start border-b px-2 py-3 hover:opacity-70"
            >
              <div dir="auto" style={{ color: theme.accent }}>{b.title}</div>
              <div style={{ color: theme.muted }} className="text-xs">
                {b.author} · {b.progress}%
              </div>
            </button>
          ))}
          {!results.length && (
            <p className="text-center py-6">{rtl ? "ما فيه كتاب بهذا الاسم" : "No matching books"}</p>
          )}
        </div>
      </div>
    </div>
  );
}
