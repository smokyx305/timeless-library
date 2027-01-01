"use client";
// أسماء الرفوف وزر إضافة رف ونقل الكتب بينها
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { ThemeConfig } from "../../config/themes";
import type { BookItem } from "../../types";
import { PER_SHELF } from "./LibraryScene";

const KEY = "timeless-shelves";
type Data = { names: string[]; where: Record<string, number> };

// يثبت كل كتاب في رفه الحالي، عشان ما تتحرك الكتب لحالها
const pin = (list: BookItem[][]) =>
  Object.fromEntries(list.flatMap((row, i) => row.map((b) => [b.id, i] as const)));

export function useShelves(books: BookItem[]) {
  const [data, setData] = useState<Data>({ names: [], where: {} });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setData(JSON.parse(saved));
    } catch {}
  }, []);

  function save(next: Data) {
    setData(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }

  const count = Math.max(1, data.names.length, Math.ceil(books.length / PER_SHELF),
    ...books.map((b) => (data.where[b.id] ?? 0) + 1));
  const rows: BookItem[][] = Array.from({ length: count }, () => []);
  // أول شي الكتب اللي حطيتها في رف معين، والباقي في أول مكان فاضي
  const rest: BookItem[] = [];
  for (const book of books) {
    const r = data.where[book.id];
    if (r !== undefined && rows[r].length < PER_SHELF) rows[r].push(book);
    else rest.push(book);
  }
  for (const book of rest) {
    const row = rows.find((x) => x.length < PER_SHELF);
    if (row) row.push(book);
    else rows.push([book]);
  }

  const fill = (length: number) => Array.from({ length }, (_, i) => data.names[i] ?? "");

  // ينفع نحذف رف إذا الباقي يكفي كل الكتب
  const canRemove = rows.length > 1 && books.length <= (rows.length - 1) * PER_SHELF;

  return {
    rows,
    names: data.names,
    canRemove,
    rename(r: number, name: string) {
      const names = fill(Math.max(data.names.length, r + 1));
      names[r] = name;
      save({ ...data, names });
    },
    add(name: string) {
      save({ names: [...fill(rows.length), name], where: { ...data.where, ...pin(rows) } });
    },
    move(id: string, r: number) {
      save({ ...data, where: { ...data.where, ...pin(rows), [id]: r } });
    },
    remove(r: number) {
      if (!canRemove) return;
      const names = fill(rows.length).filter((_, i) => i !== r);
      const next = rows.filter((_, i) => i !== r).map((row) => [...row]);
      // كتب الرف المحذوف تروح لأول رف فيه مكان
      for (const book of rows[r]) next.find((row) => row.length < PER_SHELF)?.push(book);
      save({ names, where: pin(next) });
    },
  };
}

export function ShelfControls({
  shelves, shelf, setShelf, selectedId, theme, rtl, onClearSelection,
}: {
  shelves: ReturnType<typeof useShelves>;
  shelf: number;
  setShelf: (r: number) => void;
  selectedId: string | null;
  theme: ThemeConfig;
  rtl: boolean;
  onClearSelection: () => void;
}) {
  const [editing, setEditing] = useState<"rename" | "add" | null>(null);
  const [text, setText] = useState("");
  const [menuFor, setMenuFor] = useState<number | null>(null); // الرف اللي قائمته مفتوحة
  const { rows, names } = shelves;
  // مكان أزرار النقل داخل مربع الكتاب
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setSlot(document.getElementById("shelf-move"));
  }, [selectedId]);
  const nameOf = (r: number) => names[r] || (rtl ? `الرف ${(r + 1).toLocaleString("ar-EG")}` : `Shelf ${r + 1}`);
  const color = { color: theme.accent };
  const tab = { color: theme.accent, backgroundColor: theme.headerBg, borderColor: theme.border };

  function submit() {
    const name = text.trim();
    if (name && editing === "rename") shelves.rename(shelf, name);
    if (name && editing === "add") {
      shelves.add(name);
      setShelf(rows.length);
    }
    setEditing(null);
  }

  function removeShelf() {
    const question = rtl
      ? `تبي تحذف "${nameOf(shelf)}"؟ الكتب ما تنحذف، تنتقل لرف ثاني.`
      : `Delete "${nameOf(shelf)}"? Its books move to another shelf.`;
    if (!confirm(question)) return;
    shelves.remove(shelf);
    setShelf(Math.max(0, Math.min(shelf, rows.length - 2)));
  }

  const input = (
    <form className="glass flex gap-2 px-3 py-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <input autoFocus dir="auto" value={text} maxLength={30}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
        placeholder={rtl ? "اسم الرف" : "Shelf name"}
        className="bg-transparent outline-none w-40" />
      <button type="submit" style={color}>{rtl ? "حفظ" : "Save"}</button>
    </form>
  );

  return (
    <>
      {theme.labelEn === "Black" && (
        <div aria-hidden className="absolute inset-0 z-10 pointer-events-none">
          <div className="absolute inset-0" style={{
            background: "radial-gradient(ellipse 55% 68% at 43% 28%, transparent 25%, rgba(0,0,0,0.8) 100%)",
          }} />
          <div className="absolute inset-0" style={{
            background: "radial-gradient(ellipse 18% 20% at 43% 0%, rgba(255,255,255,0.1), transparent 100%)",
          }} />
          {!selectedId && (
            <>
              {/* تغميق الكتب اللي برا السبوت لايت، بأطراف ناعمة */}
              <div className="absolute inset-x-0 top-[8%] h-[34%]" style={{
                background: "linear-gradient(90deg, rgba(0,0,0,0.5) 28%, transparent 36%, transparent 50%, rgba(0,0,0,0.5) 58%)",
                maskImage: "linear-gradient(transparent, black 30%, black 90%, transparent)",
              }} />
              <img src="/shelf.png" alt="" className="absolute left-[11%] w-[78%] top-[41%] h-[6.5%]"
                style={{ filter: "brightness(1.6)" }} />
              <img src="/shelf.png" alt="" className="absolute left-[11%] w-[78%] top-[85%] h-[7.5%]" />
            </>
          )}
          {/* الخطين تحت العناوين */}
          <div className="absolute top-[12.5%] left-[13%] right-[13%] h-px bg-white/10" />
          <div className="absolute top-[60%] left-[13%] right-[13%] h-px bg-white/10" />
        </div>
      )}

      <link rel="stylesheet" precedence="default"
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap" />

      {/* اسم الرف وزر حذفه */}
      <div dir="ltr" className={`absolute top-[7%] left-[13%] right-[13%] z-20 flex items-center gap-4 ${selectedId ? "invisible" : ""}`}>
        {editing === "rename" ? <div className="inline-block mb-1">{input}</div> : (
          <span dir="auto"
            className="select-none pb-2 text-lg font-bold uppercase tracking-wide"
            style={{ color: theme.muted, fontFamily: "'Playfair Display', serif" }}>
            {nameOf(shelf)}
          </span>
        )}
        {editing !== "rename" && (
          <div className="relative pb-2">
            <button type="button" aria-label={rtl ? "خيارات الرف" : "Shelf options"}
              className="w-8 h-8 grid place-items-center rounded-full text-lg opacity-30 hover:opacity-100 hover:bg-white/10 transition cursor-pointer"
              style={{ color: theme.muted }}
              onClick={() => setMenuFor(menuFor === shelf ? null : shelf)}>
              ⋯
            </button>
            {menuFor === shelf && (
              <>
                {/* الضغط برا القائمة يقفلها */}
                <div className="fixed inset-0" onClick={() => setMenuFor(null)} />
                <div dir={rtl ? "rtl" : "ltr"}
                  className="absolute left-0 top-9 min-w-36 rounded-xl border p-1 shadow-xl text-sm flex flex-col"
                  style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}>
                  <button type="button" style={color} className="px-3 py-2 rounded-lg text-start hover:bg-white/10 cursor-pointer"
                    onClick={() => { setMenuFor(null); setText(names[shelf] ?? ""); setEditing("rename"); }}>
                    {rtl ? "تغيير الاسم" : "Rename"}
                  </button>
                  {shelves.canRemove && (
                    <button type="button" className="px-3 py-2 rounded-lg text-start text-red-500 hover:bg-white/10 cursor-pointer"
                      onClick={() => { setMenuFor(null); removeShelf(); }}>
                      {rtl ? "حذف الرف" : "Delete shelf"}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {selectedId && slot && rows.length > 1 &&
        createPortal(
          <div className="w-full flex gap-2 items-center justify-center flex-wrap text-sm mt-3 pt-3 border-t"
            style={{ borderColor: theme.border }}>
            <span style={{ color: theme.muted }}>{rtl ? "انقل إلى:" : "Move to:"}</span>
            {rows.map((row, r) =>
              r === shelf ? null : (
                <button key={r} type="button" style={color}
                  className="soft-button px-3 py-1 text-sm disabled:opacity-40"
                  disabled={row.length >= PER_SHELF}
                  onClick={() => { shelves.move(selectedId, r); setShelf(r); }}>
                  {nameOf(r)}
                  {row.length >= PER_SHELF && (rtl ? " (ممتلئ)" : " (full)")}
                </button>
              )
            )}
          </div>,
          slot
        )}

      {/* اسم الرف اللي تحت */}
      {!selectedId && shelf < rows.length - 1 && (
        <div dir="ltr" className="absolute top-[54%] left-[13%] right-[13%] z-20">
          <button type="button" dir="auto" onClick={() => setShelf(shelf + 1)}
            className="pb-2 text-lg font-bold uppercase tracking-wide cursor-pointer"
            style={{ color: theme.muted, fontFamily: "'Playfair Display', serif" }}>
            {nameOf(shelf + 1)}
          </button>
        </div>
      )}

      {!selectedId && (
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20 flex gap-2 items-center">
          {shelf > 0 && (
            <button type="button" style={tab} className="w-24 h-9 rounded-t-2xl border border-b-0 shadow-md"
              onClick={() => { onClearSelection(); setShelf(shelf - 1); }}>▲</button>
          )}
          {shelf < rows.length - 1 ? (
            <button type="button" style={tab} className="w-24 h-9 rounded-t-2xl border border-b-0 shadow-md"
              onClick={() => { onClearSelection(); setShelf(shelf + 1); }}>▼</button>
          ) : editing === "add" ? input : (
            <button type="button" style={tab} className="w-24 h-9 rounded-t-2xl border border-b-0 shadow-md text-2xl leading-none"
              title={rtl ? "إضافة رف" : "Add shelf"}
              onClick={() => { setText(""); setEditing("add"); }}>+</button>
          )}
        </div>
      )}
    </>
  );
}