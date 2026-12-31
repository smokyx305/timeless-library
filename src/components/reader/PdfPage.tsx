// رسم صفحة الكتاب + التحديد والتظليل
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { readWords, type Word } from "../../lib/ocr";
import type { Crop, Mark, Rect } from "../../types";

export default function PdfPage({
  doc,
  num,
  night,
  maxW,
  maxH,
  selecting,
  lang,
  rtl,
  onPick,
  crop,
  zoom,
  marks,
}: {
  doc: any;
  num: number;
  night: boolean;
  maxW: number;
  maxH?: number;
  selecting: boolean;
  lang: string;
  rtl: boolean;
  onPick: (
    text: string, x: number, y: number, page: number, rects: Rect[]
  ) => void;
  marks: Mark[];
  crop: Crop;
  zoom: number;
  reading?: Rect[];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(0);
  const [words, setWords] = useState<Word[] | null>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [failed, setFailed] = useState(false);
  const dragging = useRef(false);
  const [spoken, setSpoken] = useState<Rect[]>([]);

  // التظليل يوصلنا من القارئ
  useEffect(() => {
    const onReading = (e: Event) => {
      const { page, rects } = (e as CustomEvent).detail;
      setSpoken(page === num - 1 ? rects : []);
    };
    setSpoken([]);
    window.addEventListener("reading", onReading);
    return () => window.removeEventListener("reading", onReading);
  }, [num]);

  useEffect(() => {
    let cancelled = false;
    let renderTask: any;
    setWords(null);
    setRange(null);

    (async () => {
      try {
        const pdfPage = await doc.getPage(num);
        const base = pdfPage.getViewport({ scale: 1 });
        let fit = maxW / (base.width * crop.w);
        if (maxH) fit = Math.min(fit, maxH / (base.height * crop.h));
        fit *= zoom;

        const cssW = base.width * crop.w * fit;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({
          scale: Math.max(cssW * ratio, 1400) / (base.width * crop.w),
        });

        const hidden = document.createElement("canvas");
        hidden.width = Math.floor(viewport.width);
        hidden.height = Math.floor(viewport.height);
        renderTask = pdfPage.render({
          canvas: hidden,
          canvasContext: hidden.getContext("2d")!,
          viewport,
        });
        await renderTask.promise;

        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        canvas.width = Math.floor(hidden.width * crop.w);
        canvas.height = Math.floor(hidden.height * crop.h);
        canvas
          .getContext("2d")!
          .drawImage(
            hidden,
            hidden.width * crop.x, hidden.height * crop.y,
            canvas.width, canvas.height,
            0, 0,
            canvas.width, canvas.height
          );
        setSize({ w: cssW, h: base.height * crop.h * fit });
        setWords(null);
        setReady((n) => n + 1);
      } catch (e: any) {
        if (e?.name !== "RenderingCancelledException") console.error(e);
      }
    })();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [doc, num, maxW, maxH, crop, zoom]);

  // نقرأ كلمات الصفحة أول ما يتفعل التحديد
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!selecting || !ready || words || !canvas) return;
    let cancelled = false;
    setFailed(false);
    readWords(canvas, lang)
      .then((found) => {
        if (!cancelled) setWords(found);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [selecting, ready, words, lang]);

  useEffect(() => {
    if (!selecting) setRange(null);
  }, [selecting]);

  // أقرب كلمة لمكان المؤشر
  const nearest = (e: ReactPointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    let best = -1;
    let score = Infinity;
    words?.forEach((w, i) => {
      const dx = Math.max(w.x - px, 0, px - w.x - w.w);
      const dy = Math.max(w.y - py, 0, py - w.y - w.h);
      const d = dx + dy * 4;
      if (d < score) {
        score = d;
        best = i;
      }
    });
    return best;
  };

  const from = range ? Math.min(...range) : 0;
  const to = range ? Math.max(...range) : -1;

  return (
    <div
      className="relative shrink-0 cursor-pointer"
      onClick={(e) => {
        if (selecting) return;
        const r = e.currentTarget.getBoundingClientRect();
        window.dispatchEvent(new CustomEvent("read-from", {
          detail: {
            page: num - 1,
            x: ((e.clientX - r.left) / r.width) * 100,
            y: ((e.clientY - r.top) / r.height) * 100,
          },
        }));
      }}
      style={{ width: size.w || maxW, height: size.h || undefined }}
    >
      {/* بياض الصفحة يختفي ويظهر ورق الثيم من تحته */}
      <canvas
        ref={canvasRef}
        className="block w-full h-auto"
        style={{
          mixBlendMode: night ? "screen" : "multiply",
          filter: night ? "invert(1) hue-rotate(180deg)" : undefined,
        }}
      />

      {marks.flatMap((mark) =>
        mark.rects.map((r, i) => (
          <span
            key={`${mark.id}-${i}`}
            className="absolute rounded-sm pointer-events-none"
            style={{
              left: `${r.x}%`,
              top: `${r.y}%`,
              width: `${r.w}%`,
              height: `${r.h}%`,
              backgroundColor:
                mark.kind === "note"
                  ? "rgba(255,193,7,0.38)"
                  : "rgba(46,160,90,0.3)",
            }}
          />
        ))
      )}

      {/* تظليل الكلام اللي ينقرأ الحين */}
      {spoken.map((r, i) => (
        <span
          key={`reading-${i}`}
          className="absolute rounded-sm pointer-events-none"
          style={{
            left: `${r.x}%`,
            top: `${r.y}%`,
            width: `${r.w}%`,
            height: `${r.h}%`,
            backgroundColor: night ? "rgba(210,210,210,0.3)" : "rgba(80,80,80,0.5)",
            mixBlendMode: night ? "screen" : "multiply",
          }}
        />
      ))}

      {selecting && (
        <div
          dir="ltr"
          className="absolute inset-0 cursor-text select-none"
          style={{ touchAction: "none" }}
          onPointerDown={(e) => {
            const i = nearest(e);
            if (i < 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            setRange([i, i]);
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return;
            const i = nearest(e);
            setRange((r) => (r ? [r[0], i] : r));
          }}
          onPointerUp={(e) => {
            if (!dragging.current || !words || !range) return;
            dragging.current = false;
            const i = nearest(e);
            const chosen = words.slice(
              Math.min(range[0], i),
              Math.max(range[0], i) + 1
            );
            onPick(
              chosen.map((w) => w.text).join(" "),
              e.clientX,
              e.clientY,
              num - 1,
              chosen.map(({ x, y, w, h }) => ({ x, y, w, h }))
            );
          }}
        >
          {words?.slice(from, to + 1).map((w, i) => (
            <span
              key={from + i}
              className="absolute rounded-sm"
              style={{
                left: `${w.x}%`,
                top: `${w.y}%`,
                width: `${w.w}%`,
                height: `${w.h}%`,
                backgroundColor: "rgba(60,130,246,0.35)",
              }}
            />
          ))}
          {!words && (
            <span
              dir="auto"
              className="absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-black/75 text-white text-xs px-3 py-1 whitespace-nowrap"
            >
              {failed
                ? rtl ? "تعذرت قراءة الصفحة" : "Could not read the page"
                : rtl ? "جارٍ تجهيز التحديد..." : "Preparing selection..."}
            </span>
          )}
        </div>
      )}
    </div>
  );
}