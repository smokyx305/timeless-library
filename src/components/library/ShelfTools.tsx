"use client";
// أسماء الرفوف وزر إضافة رف ونقل الكتب بينها
import { useEffect, useState } from "react";
import type { ThemeConfig } from "../../config/themes";
import type { BookItem } from "../../types";
import { PER_SHELF } from "./LibraryScene";

const KEY = "timeless-shelves";
type Data = { names: string[]; where: Record<string, number> };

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

  return {
    rows,
    names: data.names,
    rename(r: number, name: string) {
      const names = fill(Math.max(data.names.length, r + 1));
      names[r] = name;
      save({ ...data, names });
    },
    add(name: string) {
      save({ ...data, names: [...fill(rows.length), name] });
    },
    move(id: string, r: number) {
      save({ ...data, where: { ...data.where, [id]: r } });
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
  const { rows, names } = shelves;
  const nameOf = (r: number) => names[r] || (rtl ? `الرف ${r + 1}` : `Shelf ${r + 1}`);
  const color = { color: theme.accent };

  function submit() {
    const name = text.trim();
    if (name && editing === "rename") shelves.rename(shelf, name);
    if (name && editing === "add") {
      shelves.add(name);
      setShelf(rows.length);
    }
    setEditing(null);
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
      {/* end = يسار بالعربي ويمين بالإنجليزي */}
      <div className="absolute top-3 end-6 z-20">
        {editing === "rename" ? input : (
          <button type="button" style={color} className="glass px-4 py-2 text-xl"
            title={rtl ? "اضغط لتغيير الاسم" : "Click to rename"}
            onClick={() => { setText(names[shelf] ?? ""); setEditing("rename"); }}>
            {nameOf(shelf)} ✎
          </button>
        )}
      </div>

      {selectedId && rows.length > 1 && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex gap-2 items-center">
          <span>{rtl ? "انقل إلى:" : "Move to:"}</span>
          {rows.map((row, r) =>
            r === shelf || row.length >= PER_SHELF ? null : (
              <button key={r} type="button" style={color} className="glass px-3 py-1 text-sm"
                onClick={() => { shelves.move(selectedId, r); setShelf(r); }}>
                {nameOf(r)}
              </button>
            )
          )}
        </div>
      )}

      {!selectedId && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex gap-2 items-center">
          {shelf > 0 && (
            <button type="button" style={color} className="glass w-10 h-10"
              onClick={() => { onClearSelection(); setShelf(shelf - 1); }}>▲</button>
          )}
          {shelf < rows.length - 1 ? (
            <button type="button" style={color} className="glass w-10 h-10"
              onClick={() => { onClearSelection(); setShelf(shelf + 1); }}>▼</button>
          ) : editing === "add" ? input : (
            <button type="button" style={color} className="glass w-12 h-12 text-2xl"
              title={rtl ? "إضافة رف" : "Add shelf"}
              onClick={() => { setText(""); setEditing("add"); }}>+</button>
          )}
        </div>
      )}
    </>
  );
}