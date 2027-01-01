"use client";

// الصفحة الرئيسية: تجمع القطع فقط
import { useCallback, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";

import AddonsPage from "../components/AddonsPage";
import Header from "../components/Header";
import LibraryScene from "../components/library/LibraryScene";
import { ShelfControls, useShelves } from "../components/library/ShelfBar";
import BookReader from "../components/reader/BookReader";
import SearchModal from "../components/SearchModal";
import SelectedBookCard from "../components/SelectedBookCard";
import TranslateModal from "../components/TranslateModal";
import UploadPanel from "../components/UploadPanel";
import { DEFAULT_ADDONS } from "../config/addons";
import { THEMES, type ThemeKey } from "../config/themes";
import { useBooks } from "../hooks/useBooks";

export default function Home() {
  const [selected, setSelected] = useState<string | null>(null);
  const [lang, setLang] = useState<"en" | "ar">("ar");
  const [themeKey, setThemeKey] = useState<ThemeKey>("slate-gray");
  const [page, setPage] = useState<"home" | "addons">("home");
  const [addons, setAddons] = useState<string[]>(DEFAULT_ADDONS);
  const [readerOpen, setReaderOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [shelf, setShelf] = useState(0);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [arrivalId, setArrivalId] = useState<string | null>(null);

  // نتذكر الثيم اللي اخترته
  useEffect(() => {
    try {
      const saved = localStorage.getItem("timeless-theme");
      if (saved === "light-wood" || saved === "slate-gray") setThemeKey(saved);
    } catch {}
  }, []);
  function changeTheme(key: ThemeKey) {
    setThemeKey(key);
    try {
      localStorage.setItem("timeless-theme", key);
    } catch {}
  }

  const rtl = lang === "ar";
  const theme = THEMES[themeKey];

  const { books, uploads, setUploads, handleFiles, removeBook, setProgress } = useBooks(
    rtl,
    (id) => {
      // لما يوصل كتاب جديد نروح لرفه
      setSelected(null);
      setArrivalId(id);
      setPage("home");
    }
  );

  const shelves = useShelves(books);
  const { rows } = shelves;
  const shelfCount = rows.length;
  const ordered = rows.flat();
  const selectedIndex = ordered.findIndex((book) => book.id === selected);
  const selectedBook = selectedIndex !== -1 ? ordered[selectedIndex] : null;
  const shelfOf = (id: string) => rows.findIndex((row) => row.some((b) => b.id === id));

  useEffect(() => {
    if (!arrivalId) return;
    const r = shelfOf(arrivalId);
    if (r !== -1) setShelf(r);
    const timer = setTimeout(() => setArrivalId(null), 2200);
    return () => clearTimeout(timer);
  }, [arrivalId, books]);

  // الانتقال لرف الكتاب المطلوب (من البحث)
  useEffect(() => {
    if (!focusId) return;
    const r = shelfOf(focusId);
    if (r === -1) return;
    setShelf(r);
    setSelected(focusId);
    setFocusId(null);
  }, [focusId, books]);

  // التنقل بين الكتب
  const stepBook = useCallback(
    (dir: -1 | 1) => {
      if (!ordered.length) return;
      const next =
        selectedIndex === -1
          ? rows[shelf]?.[0] ?? ordered[0]
          : ordered[(selectedIndex + dir + ordered.length) % ordered.length];
      setShelf(shelfOf(next.id));
      setSelected(next.id);
    },
    [rows, selectedIndex, shelf]
  );

  // لوحة المفاتيح (القارئ له أزراره الخاصة)
  useEffect(() => {
    if (page !== "home") return;

    function onKeyDown(e: KeyboardEvent) {
      if (readerOpen) return;
      if (e.key === "Escape") setSearchOpen(false);
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;

      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && shelfCount > 1) {
        setSelected(null);
        setShelf((v) => (v + (e.key === "ArrowDown" ? 1 : -1) + shelfCount) % shelfCount);
      }
      if (e.key === "ArrowRight") stepBook(1);
      if (e.key === "ArrowLeft") stepBook(-1);
      if (e.key === "Escape") {
        setSelected(null);
        setTranslateOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [page, rtl, stepBook, readerOpen, shelfCount]);

  return (
    <main
      dir={rtl ? "rtl" : "ltr"}
            style={{ backgroundColor: theme.pageBg, color: theme.text, ["--solid" as string]: theme.headerBg }}
      className={page === "home" ? "h-screen flex flex-col overflow-hidden" : "min-h-screen flex flex-col"}
    >
      {uploads.length > 0 && (
        <UploadPanel uploads={uploads} theme={theme} rtl={rtl} onClose={() => setUploads([])} />
      )}

      <Header
        theme={theme}
        setThemeKey={changeTheme}
        rtl={rtl}
        page={page}
        onPage={(target) => {
          setPage(target);
          setSelected(null);
          setReaderOpen(false);
        }}
        onHome={() => {
          setPage("home");
          setSelected(null);
        }}
        onFiles={handleFiles}
        onSearch={() => {
          setPage("home");
          setSearchOpen(true);
        }}
        onToggleLang={() => setLang(lang === "en" ? "ar" : "en")}
      />

      {searchOpen && (
        <SearchModal
          books={books}
          theme={theme}
          rtl={rtl}
          onClose={() => setSearchOpen(false)}
          onPick={(id) => {
            setFocusId(id);
            setSearchOpen(false);
          }}
        />
      )}

      {translateOpen && (
        <TranslateModal theme={theme} rtl={rtl} onClose={() => setTranslateOpen(false)} />
      )}

      {page === "home" && (
        <section className="flex-1 min-h-0 w-full relative overflow-hidden">
          <Canvas
            shadows
            camera={{ position: [0, -0.95, 7.6], rotation: [0, 0, 0], fov: 40 }}
            dpr={[1, 1.75]}
            gl={{ antialias: true, alpha: false }}
            onPointerMissed={() => setSelected(null)}
          >
            <LibraryScene
              rows={rows}
              selectedId={selected}
              onSelect={setSelected}
              onMove={(id, r) => { shelves.move(id, r); setShelf(r); }}
              theme={theme}
              shelf={shelf}
              arrivalId={arrivalId}
            />
          </Canvas>

          <ShelfControls
            shelves={shelves}
            shelf={shelf}
            setShelf={setShelf}
            selectedId={selected}
            theme={theme}
            rtl={rtl}
            onClearSelection={() => setSelected(null)}
          />

          {/* الأسهم: اليمين للكتاب التالي، لأن الكتب تبدأ من اليسار */}
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              dir="ltr"
              onClick={() => stepBook(dir)}
              aria-label={dir === 1 ? (rtl ? "الكتاب التالي" : "Next book") : rtl ? "الكتاب السابق" : "Previous book"}
              style={{ color: theme.accent, backgroundColor: theme.headerBg, borderColor: theme.border }}
              className={`absolute top-[45%] -translate-y-1/2 ${dir === 1 ? "right-[3%]" : "left-[3%]"} w-12 h-12 grid place-items-center rounded-full border shadow-md z-20`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={dir === 1 ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} />
              </svg>
            </button>
          ))}

          {selectedBook && (
            <SelectedBookCard
              book={selectedBook}
              theme={theme}
              rtl={rtl}
              onClose={() => setSelected(null)}
              onRead={() => {
                if (!selectedBook.fileUrl || selectedBook.fileType !== "pdf") {
                  alert(rtl ? "أضف كتاب PDF لقراءته." : "Upload a PDF to read it.");
                  return;
                }
                setReaderOpen(true);
              }}
              onDelete={async () => {
                if (await removeBook(selectedBook.id)) {
                  setSelected(null);
                  setShelf(0);
                }
              }}
            />
          )}

          {readerOpen && selectedBook?.fileUrl && (
            <BookReader
              url={selectedBook.fileUrl}
              title={selectedBook.title}
              rtl={rtl}
              addons={addons}
              onClose={() => setReaderOpen(false)}
              onProgress={(progress) => setProgress(selectedBook.id, progress)}
            />
          )}
        </section>
      )}

      {page === "addons" && (
        <AddonsPage theme={theme} rtl={rtl} addons={addons} setAddons={setAddons} />
      )}
    </main>
  );
}