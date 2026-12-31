// شاشة القراءة
import { useEffect, useMemo, useRef, useState } from "react";
import { ARABIC } from "../../config/fonts";
import { drawPaper, PAPERS, type Paper } from "../../config/papers";
import { findCrop, FULL, getPdfJs } from "../../lib/pdf";
import { translateLong } from "../../lib/translate";
import type { Crop, Mark, Picked, Rect } from "../../types";
import Dictionary from "./Dictionary";
import PdfPage from "./PdfPage";
import SelectionPopup from "./SelectionPopup";
import ReadAloud from "./ReadAloud";
interface BookReaderProps {
  url: string;
  title: string;
  rtl: boolean;
  addons: string[];
  onClose: () => void;
  onProgress: (percent: number) => void;
}

export default function BookReader({ url, title, rtl, addons, onClose, onProgress }: BookReaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<any>(null);
  const [reading, setReading] = useState<Rect[]>([]);
  const [page, setPage] = useState(0);
  const [paper, setPaper] = useState<Paper>("classic");
  const [spread, setSpread] = useState(false);
  const [bookRtl, setBookRtl] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [note, setNote] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const [translation, setTranslation] = useState("");
  const request = useRef(0);
  const [crop, setCrop] = useState<Crop>(FULL);
  const [zoom, setZoom] = useState(1);
  const [mark, setMark] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [full, setFull] = useState(false);
  const [error, setError] = useState("");
  // نفس حركة الشريط العلوي: الشريط السفلي وشريط التمرير يطلعون لما يوصل الماوس لطرفهم
  const [bottomShown, setBottomShown] = useState(false);
  const [sideShown, setSideShown] = useState(false);
    const [idle, setIdle] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 2000);
    };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
    };
  }, []);
  const bottomRef = useRef<HTMLDivElement>(null);

  function trackEdge(e: React.PointerEvent) {
    const box = rootRef.current!.getBoundingClientRect();
    const fromBottom = box.bottom - e.clientY;
    const fromSide = rtl ? e.clientX - box.left : box.right - e.clientX; // يسار بالعربي
    setBottomShown(fromBottom < (bottomShown ? (bottomRef.current?.offsetHeight ?? 80) + 24 : 60));
    setSideShown(fromSide < 40);
  }

  const total = doc?.numPages ?? 0;
  const saveKey = `timeless:${title}`;

  // تحميل الكتاب والرجوع لآخر صفحة
  useEffect(() => {
    let cancelled = false;
    let task: any;

    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url
        ).toString();
        if (cancelled) return;

        const base = `https://unpkg.com/pdfjs-dist@${pdfjs.version}`;
        task = pdfjs.getDocument({
          url,
          cMapUrl: `${base}/cmaps/`,
          cMapPacked: true,
          wasmUrl: `${base}/wasm/`,
          standardFontDataUrl: `${base}/standard_fonts/`,
        });
        const pdf = await task.promise;
        if (cancelled) return;

        let saved = 0;
        try {
          saved = Number(localStorage.getItem(saveKey)) || 0;
        } catch {}
        setPage(Math.min(saved, pdf.numPages - 1));
        // نعرف إذا الكتاب عربي حتى نرتب الصفحتين من اليمين
        let sample = "";
        for (let n = Math.min(5, pdf.numPages); n <= Math.min(12, pdf.numPages); n++) {
          const c = await (await pdf.getPage(n)).getTextContent();
          sample += c.items.map((i: any) => i.str).join("");
        }
        if (cancelled) return;
        const margins = await findCrop(pdf);
        if (cancelled) return;
        setCrop(margins);
        setBookRtl(ARABIC.test(sample));
        try {
          const value = localStorage.getItem(`${saveKey}:mark`);
          if (value !== null) setMark(Number(value));
        } catch {}
        setDoc(pdf);
      } catch (e) {
        console.error(e);
        if (!cancelled)
          setError(rtl ? "تعذر فتح الكتاب." : "Unable to open the book.");
      }
    })();

    return () => {
      cancelled = true;
      task?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // حفظ موضع التوقف
  useEffect(() => {
    if (!doc) return;
    try {
      localStorage.setItem(saveKey, String(page));
    } catch {}
  }, [doc, page, saveKey]);

  // الغلاف (page = 0) يظهر لوحده
  const pair = spread && page > 0 && page + 1 < total;
  const lastIndex = pair ? page + 1 : page;
  const label = pair ? `${page + 1}-${page + 2}` : `${page + 1}`;

  const go = (n: number) =>
    setPage((p) => {
      let next = p + n;
      if (spread) {
        if (p === 0) next = n > 0 ? 1 : 0;
        else next = Math.max(0, p + n * 2);
      }
      return next > total - 1 ? p : Math.max(0, next);
    });

  useEffect(() => {
    if (spread && page > 0 && page % 2 === 0) setPage(page - 1);
  }, [spread, page]);

  // حجم منطقة القراءة
  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setArea({
        w: Math.floor(entry.contentRect.width),
        h: Math.floor(entry.contentRect.height),
      })
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [page]);

  const canTranslate = addons.includes("translate");
  const canSaveWords = addons.includes("dictionary");
  const canNote = addons.includes("notes");
  const canSpeak = addons.includes("pronunciation");
  const canSelect = canTranslate || canSaveWords || canNote || canSpeak;

  // تظهر الترجمة مباشرة بعد التحديد
  async function showPicked(
    text: string, clientX: number, clientY: number,
    onPage: number, rects: Rect[]
  ) {
    const box = rootRef.current!.getBoundingClientRect();
    const x = Math.max(8, Math.min(clientX - box.left - 160, box.width - 328));
    const below = clientY - box.top + 16;
    const y = below + 330 > box.height ? Math.max(8, below - 360) : below;
    const id = ++request.current;
    setPicked({ text, x, y, page: onPage, rects });
    setTranslation("");
    setNote("");
    if (!canTranslate) return;
    try {
      const result = await translateLong(text);
      if (id === request.current) setTranslation(result);
    } catch {
      if (id === request.current)
        setTranslation(rtl ? "تعذرت الترجمة" : "Translation failed");
    }
  }

  // قاموس الكتاب وملاحظاته
  useEffect(() => {
    try {
      setMarks(JSON.parse(localStorage.getItem(`${saveKey}:marks`) || "[]"));
    } catch {}
  }, [saveKey]);

  function storeMarks(next: Mark[]) {
    setMarks(next);
    try {
      localStorage.setItem(`${saveKey}:marks`, JSON.stringify(next));
    } catch {
      alert(rtl ? "تعذر الحفظ" : "Could not save");
    }
  }

  function addMark(kind: Mark["kind"]) {
    if (!picked) return;
    storeMarks([
      ...marks,
      {
        id: `${Date.now()}`,
        kind,
        page: picked.page,
        text: picked.text,
        translation,
        note: note.trim(),
        rects: picked.rects,
      },
    ]);
    setPicked(null);
  }

  const shownMarks = marks.filter((m) =>
    m.kind === "note" ? canNote : canSaveWords
  );

  useEffect(() => setPicked(null), [page, selecting, spread]);

  // نسبة التقدم
  const lastShown = Math.min(lastIndex + 1, total);
  const percent = total ? Math.round((lastShown / total) * 100) : 0;

  useEffect(() => {
    if (!total) return;
    try {
      localStorage.setItem(`${saveKey}:progress`, String(percent));
    } catch {}
    onProgress(percent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [percent, total]);

  function saveProgress() {
    try {
      localStorage.setItem(`${saveKey}:mark`, String(page));
      setMark(page);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      alert(rtl ? "تعذر الحفظ" : "Could not save");
    }
  }

  // ورق الثيم يغطي شاشة القراءة كلها
  const background = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 1080;
    drawPaper(canvas.getContext("2d")!, 1920, 1080, paper, 7);
    return `url(${canvas.toDataURL("image/jpeg", 0.9)})`;
  }, [paper]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "TEXTAREA") return;
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "Escape" && !document.fullscreenElement) onClose();
    };
    const onFull = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFull);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFull);
    };
  });

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen();
  };

  const skin = PAPERS[paper];
  // أزرار شفافة بلون حبر الورق
  const btn = {
    backgroundColor: "transparent",
    color: skin.ink,
    border: `1px solid ${skin.ink}40`,
    backdropFilter: "blur(8px)",
  };
  const small = "rounded-lg px-3 py-1.5 text-sm cursor-pointer";

  return (
    <div className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-3">
      <div
        ref={rootRef}
        onPointerMove={trackEdge}
        onPointerDown={trackEdge}
        onPointerLeave={() => {
          setBottomShown(false);
          setSideShown(false);
        }}
        style={{
          backgroundColor: skin.bg,
          backgroundImage: background,
          backgroundSize: "100% 100%",
          borderColor: skin.btn,
          color: skin.ink,
        }}
        className={`relative w-full flex flex-col overflow-hidden ${
          full ? "h-full" : "max-w-5xl h-[94%] rounded-2xl border"
        }`}
      >
        <div
          className="flex items-center gap-2 flex-wrap p-3 border-b shrink-0"
          style={{ borderColor: skin.btn + "55" }}
        >
          <h2
            dir="auto"
            className="classic text-lg truncate flex-1 min-w-32"
            style={{ color: skin.ink }}
          >
            {title}
          </h2>
              <select
                value={paper}
                onChange={(e) => setPaper(e.target.value as Paper)}
                style={btn}
                className={small}
              >
                {(Object.keys(PAPERS) as Paper[]).map((k) => (
                  <option key={k} value={k} style={{ backgroundColor: skin.bg, color: skin.ink }}>
                    {rtl ? PAPERS[k].ar : PAPERS[k].en}
                  </option>
                ))}
              </select>
              <button
                style={btn}
                className={small}
                onClick={() => setZoom((z) => Math.max(0.8, z - 0.1))}
              >
                أ−
              </button>
              <button
                style={btn}
                className={small}
                onClick={() => setZoom((z) => Math.min(1.8, z + 0.1))}
              >
                أ+
              </button>
              <button
                style={btn}
                className={small}
                onClick={() => {
                  if (!spread && !document.fullscreenElement) toggleFull();
                  setSpread(!spread);
                }}
              >
                {spread
                  ? rtl ? "صفحة واحدة" : "One page"
                  : rtl ? "صفحتين" : "Two pages"}
              </button>
              {canSelect && (
              <button
                style={btn}
                className={`${small} ${selecting ? "ring-2 ring-blue-500" : ""}`}
                onClick={() => setSelecting(!selecting)}
              >
                {selecting
                  ? rtl ? "إيقاف التحديد" : "Stop selecting"
                  : rtl ? "تحديد نص" : "Select text"}
              </button>
              )}
              {(canSaveWords || canNote) && (
                <button
                  style={btn}
                  className={small}
                  onClick={() => setListOpen(!listOpen)}
                >
                  {rtl ? "قاموس الكتاب" : "Book dictionary"} ({shownMarks.length})
                </button>
              )}
             <ReadAloud doc={doc} page={page} rtl={rtl} style={btn} crop={page === 0 ? FULL : crop} lang={bookRtl ? "ara" : "eng"} onHighlight={setReading} />
          <button style={btn} className={small} onClick={toggleFull}>
            
            {full
              ? rtl ? "تصغير" : "Exit full screen"
              : rtl ? "ملء الشاشة" : "Full screen"}
          </button>
          <button
            className="text-xl px-2"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              onClose();
            }}
          >
            ✕
          </button>
        </div>

        <div
          key={page}
          ref={areaRef}
          className="flex-1 min-h-0 overflow-auto p-2"
          style={{
            // المسار شفاف عشان ما يطلع خط أسود جنب الورق
            scrollbarColor: sideShown ? `${skin.ink}66 transparent` : "transparent transparent",
          }}
          onScroll={() => setPicked(null)}
        >
          {error && <p className="text-center text-red-400">{error}</p>}
          {!doc && !error && (
            <p className="text-center">{rtl ? "جارٍ التحميل..." : "Loading..."}</p>
          )}

          {doc && area.w > 0 && (
            <div
              dir={bookRtl ? "rtl" : "ltr"}
              className="flex justify-center items-start gap-6 w-max min-w-full"
            >
              {(pair ? [page, page + 1] : [page])
                .map((n) => (
                  <PdfPage
                    key={n}
                    doc={doc}
                    num={n + 1}
                    night={!!PAPERS[paper].dark}
                    maxW={spread ? (area.w - 24) / 2 : Math.min(area.w, 900)}
                    crop={n === 0 ? FULL : crop}
                    zoom={zoom}
                    maxH={spread ? area.h : undefined}
                    selecting={selecting && canSelect}
                    marks={shownMarks.filter((m) => m.page === n)}
reading={n === page ? reading : []}

                    lang={bookRtl ? "ara" : "eng"}
                    rtl={rtl}
                    onPick={(t, x, y, pg, r) => void showPicked(t, x, y, pg, r)}
                  />
                ))}
            </div>
          )}

        </div>

        {doc && (
          <div
            ref={bottomRef}
            className={`absolute bottom-0 inset-x-0 z-20 transition duration-300 ${
              bottomShown ? "" : "translate-y-full opacity-0 pointer-events-none"
            }`}
            style={{ backgroundColor: skin.bg }}
          >
          <div className="h-1.5 shrink-0" style={{ backgroundColor: skin.btn + "33" }}>
            <div
              className="h-full transition-all"
              style={{ width: `${percent}%`, backgroundColor: skin.btn }}
            />
          </div>
          <div
            className="flex items-center justify-between gap-3 p-3 border-t shrink-0"
            style={{ borderColor: skin.btn + "55" }}
          >
            <button
              style={btn}
              className="rounded-lg px-5 py-2 disabled:opacity-30"
              disabled={page === 0}
              onClick={() => go(-1)}
            >
              {rtl ? "السابق" : "Previous"}
            </button>
            <div className="flex items-center justify-center gap-3 flex-wrap text-sm">
              <form
  dir="ltr"
  className="flex items-center gap-1"
  onSubmit={(e) => {
    e.preventDefault();
    (e.currentTarget.elements[0] as HTMLInputElement).blur();
  }}
>
  <input
    key={page}
    defaultValue={page + 1}
    inputMode="numeric"
    className="w-16 rounded-lg px-2 py-1 text-center bg-transparent"
    style={{ border: `1px solid ${skin.ink}40`, color: skin.ink }}
    onFocus={(e) => e.target.select()}
    onKeyDown={(e) => e.stopPropagation()}
    onBlur={(e) => {
      // يقبل الأرقام العربية بعد
      const typed = e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
      const n = Math.min(total, Math.max(1, parseInt(typed, 10) || page + 1));
      e.target.value = String(n);
      setPage(n - 1);
    }}
  />
  {pair && <span>-{page + 2}</span>}
  <span>/ {total}</span>
</form>
              <span>{rtl ? `التقدم ${percent}%` : `${percent}% read`}</span>
              <button style={btn} className={small} onClick={saveProgress}>
                {saved
                  ? rtl ? "تم الحفظ ✓" : "Saved ✓"
                  : rtl ? "حفظ التقدم" : "Save progress"}
              </button>
              {mark !== null && mark !== page && (
                <button
                  className="underline"
                  onClick={() => setPage(Math.min(mark, total - 1))}
                >
                  {rtl ? `ارجع للمحفوظ (${mark + 1})` : `Go to saved (${mark + 1})`}
                </button>
              )}
            </div>
            <button
              style={btn}
              className="rounded-lg px-5 py-2 disabled:opacity-30"
              disabled={lastIndex >= total - 1}
              onClick={() => go(1)}
            >
              {rtl ? "التالي" : "Next"}
            </button>
          </div>
          </div>
        )}

        {picked && (
          <SelectionPopup
            picked={picked}
            paper={paper}
            btn={btn}
            rtl={rtl}
            translation={translation}
            note={note}
            setNote={setNote}
            canTranslate={canTranslate}
            canSaveWords={canSaveWords}
            canNote={canNote}
            canSpeak={canSpeak}
            onSave={addMark}
            onClose={() => setPicked(null)}
          />
        )}

        {listOpen && (canSaveWords || canNote) && (
          <Dictionary
            marks={shownMarks}
            paper={paper}
            rtl={rtl}
            onOpen={(n) => {
              setPage(n);
              setListOpen(false);
            }}
            onDelete={(id) => storeMarks(marks.filter((x) => x.id !== id))}
            onClose={() => setListOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
