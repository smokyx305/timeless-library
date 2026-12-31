"use client";
import React, { useEffect, useRef, useState } from "react";
import { readWords, type Word } from "../../lib/ocr";
import type { Crop, Rect } from "../../types";

// أصوات مايكروسوفت العربية (تشتغل داخل تطبيق الويندوز بس)
declare global {
  interface Window { tts?: (text: string, voice: string) => Promise<Uint8Array> }
}

const PEOPLE: Record<string, { ar: string; en: string; female: boolean; pitch: number; rate: number; cloud?: string }> = {
  zariyah: { ar: "إيما", en: "Emma", female: true, pitch: 1, rate: 1, cloud: "ar-SA-ZariyahNeural" },
  hamed: { ar: "آرثر", en: "Arthur", female: false, pitch: 1, rate: 1, cloud: "ar-SA-HamedNeural" },
  boy: { ar: "ليو", en: "Leo", female: false, pitch: 1.5, rate: 1 },
  woman: { ar: "صوفيا", en: "Sophia", female: true, pitch: 0.8, rate: 0.85 },
};
const FEMALE = /zariyah|hoda|salma|fatima|amina|zira|aria|jenny|samantha/i;
const MALE = /hamed|naayf|shakir|hamdan|david|mark|guy|maged|daniel/i;

// نقسم الكلام على نهاية الجمل، والجملة الطويلة جدًا على الفاصلة
// (ما نطول المقطع لأن بعض الأصوات توقف في النص الطويل)
function split(words: Word[]) {
  const chunks: Word[][] = [];
  let current: Word[] = [];
  let length = 0;
  for (const word of words) {
    current.push(word);
    length += word.text.length + 1;
    const sentence = /[.!?؟]["'”’)]*$/.test(word.text);
    const pause = length > 140 && /[,،؛;:]$/.test(word.text);
    const tooLong = length > 220 && !/[-‐]$/.test(word.text);
    if (sentence || pause || tooLong) {
      chunks.push(current);
      current = [];
      length = 0;
    }
  }
  if (current.length) chunks.push(current);
  return chunks;
}

const box = ({ x, y, w, h }: Word): Rect => ({ x, y, w, h });

const LINK = /https?:|www|\.(com|net|org|info)|blogspot/i;

type Area = { left: number; right: number; top: number; bottom: number };

// أماكن الصور داخل الصفحة (نتتبع أوامر الرسم في ملف الـ PDF)
async function imageAreas(pdfPage: any, viewport: any, full: HTMLCanvasElement, part: HTMLCanvasElement, crop: Crop) {
  const { fnArray, argsArray } = await pdfPage.getOperatorList();
  const mul = (a: number[], b: number[]) => [
    a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
  ];
  let m = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  const found: Area[] = [];
  fnArray.forEach((fn: number, i: number) => {
    // أرقام أوامر pdf.js: حفظ 10، استرجاع 11، تحويل 12، نموذج 74/75، صور 83/85/86
    if (fn === 10) stack.push(m);
    else if (fn === 11 || fn === 75) m = stack.pop() ?? m;
    else if (fn === 12) m = mul(m, argsArray[i]);
    else if (fn === 74) {
      stack.push(m);
      if (argsArray[i]?.[0]) m = mul(m, Array.from(argsArray[i][0] as number[]));
    } else if (fn === 83 || fn === 85 || fn === 86) {
      const points = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) =>
        viewport.convertToViewportPoint(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])
      );
      const xs = points.map((p: number[]) => ((p[0] - full.width * crop.x) / part.width) * 100);
      const ys = points.map((p: number[]) => ((p[1] - full.height * crop.y) / part.height) * 100);
      const area = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
      // الصورة اللي تغطي الصفحة كلها معناها كتاب مصور، فما نتخطاها
      if ((area.right - area.left) * (area.bottom - area.top) < 6000) found.push(area);
    }
  });
  return found;
}

// نرسم الجزء الظاهر من الصفحة ونقرأ كلماته
async function visibleWords(doc: any, page: number, crop: Crop, lang: string) {
  const pdfPage = await doc.getPage(page + 1);
  const base = pdfPage.getViewport({ scale: 1 });
  const viewport = pdfPage.getViewport({ scale: 1400 / (base.width * crop.w) });
  const full = document.createElement("canvas");
  full.width = Math.floor(viewport.width);
  full.height = Math.floor(viewport.height);
  await pdfPage.render({ canvas: full, canvasContext: full.getContext("2d")!, viewport }).promise;

  const part = document.createElement("canvas");
  part.width = Math.floor(full.width * crop.w);
  part.height = Math.floor(full.height * crop.h);
  part.getContext("2d")!.drawImage(
    full,
    full.width * crop.x, full.height * crop.y, part.width, part.height,
    0, 0, part.width, part.height
  );
  const words = await readWords(part, lang);
  // أماكن النص الحقيقي في الملف (بالنسبة المئوية)، الصور ما لها نص
  const content = await pdfPage.getTextContent();
  const areas = content.items
    .filter((i: any) => i.str?.trim())
    .map((i: any) => {
      const [x1, y1] = viewport.convertToViewportPoint(i.transform[4], i.transform[5]);
      const [x2, y2] = viewport.convertToViewportPoint(i.transform[4] + i.width, i.transform[5] + i.height);
      const px = (x: number) => ((x - full.width * crop.x) / part.width) * 100;
      const py = (y: number) => ((y - full.height * crop.y) / part.height) * 100;
      return { str: String(i.str).replace(/\s/g, ""), left: px(Math.min(x1, x2)), right: px(Math.max(x1, x2)), top: py(Math.min(y1, y2)), bottom: py(Math.max(y1, y2)) };
    });
  const inText = (w: Word) => {
    // الصفحات المصورة ما فيها طبقة نص، فما نفلتر
    if (areas.length === 0) return true;
    const x = w.x + w.w / 2;
    const y = w.y + w.h / 2;
    return areas.some((a: any) => x >= a.left - 1 && x <= a.right + 1 && y >= a.top - 0.7 && y <= a.bottom + 0.7);
  };

  // نجمع الكلمات سطر سطر، وأي سطر فيه رابط نشيله كله (حتى لو انقرأ متقطع)
  const lines: Word[][] = [];
  for (const w of words) {
    const line = lines.find((l) => Math.abs(l[0].y + l[0].h / 2 - (w.y + w.h / 2)) < Math.max(l[0].h, w.h) * 0.6);
    if (line) line.push(w);
    else lines.push([w]);
  }
  const bad = new Set<Word>();
  for (const line of lines) {
    const joined = line.map((w) => w.text).join("").replace(/\s/g, "");
    if (LINK.test(joined)) line.forEach((w) => bad.add(w));
  }

  // ونشيل الرابط من طبقة نص الملف بعد (أدق من التعرف على الصورة)
  const linkAreas = areas.filter((a: any) => LINK.test(a.str));
  const images = await imageAreas(pdfPage, viewport, full, part, crop);
  const inside = (w: Word, a: Area) => {
    const x = w.x + w.w / 2;
    const y = w.y + w.h / 2;
    return x >= a.left && x <= a.right && y >= a.top - 0.7 && y <= a.bottom + 0.7;
  };

  return words.filter(
    (w) =>
      /[\p{L}\p{N}]/u.test(w.text) &&
      !bad.has(w) &&
      !linkAreas.some((a: any) => inside(w, a)) &&
      !images.some((a) => inside(w, a)) &&
      inText(w)
  );
}

// الكلمة المقسومة بشرطة آخر السطر نرجع نوصلها
const textsOf = (chunk: Word[]) =>
  chunk.map((w) => {
    const t = w.text.normalize("NFKC").replace(/\u0640/g, ""); // نشيل المد (ـــ)
    return /[-‐]$/.test(t) ? t.slice(0, -1) : t + " ";
  });

// زر واحد يجمع القارئ والسرعة وعلو الصوت، بنفس ألوان الثيم
function Settings({ rtl, style, who, onWho, speed, onSpeed, volume, onVolume, onVolumeCommit }: {
  rtl: boolean;
  style?: React.CSSProperties;
  who: string;
  onWho: (value: string) => void;
  speed: number;
  onSpeed: (value: number) => void;
  volume: number;
  onVolume: (value: number) => void;
  onVolumeCommit: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [bg, setBg] = useState("#fff");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  // ناخذ لون خلفية الصفحة اللي ورا الزر
  function toggle() {
    let el: HTMLElement | null = root.current;
    while (el) {
      const color = getComputedStyle(el).backgroundColor;
      if (color !== "transparent" && !/,\s*0\)$/.test(color)) {
        setBg(color);
        break;
      }
      el = el.parentElement;
    }
    setOpen(!open);
  }

  const chip = (active: boolean): React.CSSProperties => ({
    border: active ? `2px solid ${style?.color}` : style?.border,
    fontWeight: active ? 700 : 400,
  });

  return (
    <div ref={root} className="relative">
      <button type="button" aria-expanded={open} onClick={toggle} style={style}
        className="rounded-lg px-3 py-1.5 text-sm cursor-pointer">
        {rtl ? "إعدادات الصوت" : "Voice settings"} ▾
      </button>
      {open && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-50 w-64 rounded-lg p-3 shadow-lg flex flex-col gap-3 text-sm"
          style={{ backgroundColor: bg, color: style?.color, border: style?.border }}>
          <div>
            <p className="mb-1">{rtl ? "القارئ" : "Reader"}</p>
            <div className="grid grid-cols-2 gap-1">
              {Object.keys(PEOPLE).map((id) => (
                <button key={id} type="button" onClick={() => onWho(id)} style={chip(id === who)}
                  className="rounded-md px-2 py-1 cursor-pointer">
                  {rtl ? PEOPLE[id].ar : PEOPLE[id].en}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1">{rtl ? "السرعة" : "Speed"}</p>
            <div className="grid grid-cols-4 gap-1" dir="ltr">
              {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((n) => (
                <button key={n} type="button" onClick={() => onSpeed(n)} style={chip(n === speed)}
                  className="rounded-md py-1 cursor-pointer">
                  {n}x
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1">{rtl ? "الصوت" : "Volume"} <span dir="ltr">{volume}%</span></p>
            <input type="range" min={0} max={100} value={volume} dir="ltr"
              className="w-full block cursor-pointer" style={{ accentColor: style?.color }}
              onKeyDown={(e) => e.stopPropagation()}
              onChange={(e) => onVolume(Number(e.target.value))}
              onPointerUp={onVolumeCommit} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReadAloud({ doc, page, rtl, style, crop, lang }: {
  doc: any;
  page: number;
  rtl: boolean;
  style?: React.CSSProperties;
  crop: Crop;
  lang: string;
  onHighlight?: (rects: Rect[]) => void;
}) {
  const [who, setWho] = useState("zariyah");
  const [speed, setSpeed] = useState(1);
  const [status, setStatus] = useState<"off" | "loading" | "on">("off");
  const run = useRef(0); // يتغير مع كل تشغيل أو إيقاف عشان نتجاهل القديم
  const chunks = useRef<Word[][]>([]);
  const index = useRef(0);
  const queue = useRef<SpeechSynthesisUtterance[]>([]); // نحتفظ فيها عشان المتصفح ما يضيعها

  const audio = useRef<HTMLAudioElement | null>(null);
  const rateRef = useRef(1);
  const wordRef = useRef(0);
  const volumeRef = useRef(100);
  const [volume, setVolume] = useState(100);
  // نحفظ كلمات كل صفحة عشان ما نعيد قراءتها
  const cache = useRef(new WeakMap<object, Map<string, Promise<Word[]>>>());
  function wordsFor(num: number) {
    let pages = cache.current.get(doc);
    if (!pages) cache.current.set(doc, (pages = new Map()));
    const area = num === 0 ? { x: 0, y: 0, w: 1, h: 1 } : crop;
    const key = [num, lang, area.x, area.y, area.w, area.h].join("|");
    let words = pages.get(key);
    if (!words) {
      words = visibleWords(doc, num, area, lang);
      pages.set(key, words);
      words.catch(() => pages.delete(key));
    }
    return words;
  }

  // نجهز الصفحة من أول ما تنفتح، قبل ما تضغط "اقرأ لي"
  useEffect(() => {
    if (!doc) return;
    const timer = setTimeout(() => void wordsFor(page).catch(() => {}), 700);
    return () => clearTimeout(timer);
  }, [doc, page, lang, crop.x, crop.y, crop.w, crop.h]);

  // نشغل الجملة ونجهز اللي بعدها بنفس الوقت
  async function playCloud(start: number, rate: number, voice: string, id: number) {
    const ready = new Map<number, Promise<Uint8Array>>();
    const get = (i: number) => {
      let data = ready.get(i);
      if (!data) {
        const ask = () => window.tts!(textsOf(chunks.current[i]).join(""), voice);
        data = ask().catch(ask);
        data.catch(() => {});
        ready.set(i, data);
      }
      return data;
    };
    try {
      for (let i = start; i < chunks.current.length; i++) {
        const current = get(i);
        for (let n = i + 1; n <= i + 2 && n < chunks.current.length; n++) void get(n);
        const data = await current;
        if (id !== run.current) return;
        const url = URL.createObjectURL(new Blob([data as BlobPart], { type: "audio/mpeg" }));
        const player = new Audio(url);
        player.playbackRate = rateRef.current;
        player.volume = volumeRef.current / 100;
        audio.current = player;
        index.current = i;
        wordRef.current = 0;
        player.ontimeupdate = () => {
          if (id !== run.current || !player.duration) return;
          const texts = textsOf(chunks.current[i]);
          const at = (player.currentTime / player.duration) * texts.join("").length;
          let end = 0;
          const n = texts.findIndex((t) => (end += t.length) > at);
          if (n >= 0) highlight([box(chunks.current[i][n])]);
        };
        setStatus("on");
        await new Promise<void>((resolve, reject) => {
          player.onended = () => resolve();
          player.onerror = () => reject(new Error("audio"));
          player.play().catch(reject);
        });
        URL.revokeObjectURL(url);
      }
      if (id === run.current) finishPage();
    } catch (e) {
      if (id !== run.current) return;
      console.error(e);
      stop();
      alert(rtl ? "تعذر تشغيل الصوت، تأكد من الإنترنت" : "Could not play the voice, check your internet");
    }
  }

  const anchor = useRef<HTMLSpanElement>(null); // مكاننا داخل الشريط العلوي
  const autoNext = useRef(false); // نكمل القراءة بعد قلب الصفحة
  const emptyPages = useRef(0);
  const pageRef = useRef(page);
  pageRef.current = page;
  const whoRef = useRef(who);
  whoRef.current = who;

  // الشريط العلوي يختفي، ويطلع إذا رفعت السهم فوق
  useEffect(() => {
    const bar = anchor.current?.parentElement;
    const frame = bar?.parentElement;
    if (!bar || !frame) return;
    const old = bar.style.cssText;
    Object.assign(bar.style, {
      position: "absolute", top: "0", left: "0", right: "0", zIndex: "30",
      transition: "transform .25s, opacity .25s",
    });
    let shown = false;
    const show = (value: boolean) => {
      shown = value;
      bar.style.backgroundColor = getComputedStyle(frame).backgroundColor;
      bar.style.transform = value ? "none" : "translateY(-100%)";
      bar.style.opacity = value ? "1" : "0";
      bar.style.pointerEvents = value ? "auto" : "none";
    };
    show(false);
    const move = (e: PointerEvent) => {
      const y = e.clientY - frame.getBoundingClientRect().top;
      const limit = shown ? bar.offsetHeight + 24 : 60;
      // ما نخفيه وفيه قائمة مفتوحة
      show(y < limit || !!bar.querySelector('[aria-expanded="true"]'));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", move);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      bar.style.cssText = old;
    };
  }, []);

  // خلصت الصفحة: نقرأ اللي جنبها أو نقلب ونكمل
  function finishPage() {
    const num = target.current;
    const current = pageRef.current;
    const total = doc.numPages;
    const spread = /صفحة واحدة|One page/.test(anchor.current?.parentElement?.textContent ?? "");
    if (spread && current > 0 && num === current && current + 1 < total) {
      void start(current + 1, undefined, true);
      return;
    }
    stop();
    if (num >= total - 1) return;
    autoNext.current = true;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: rtl ? "ArrowLeft" : "ArrowRight" }));
  }

  const target = useRef(page); // الصفحة اللي تنقرأ الحين

  // نرسل التظليل للصفحة نفسها
  const tracksWords = useRef(false); // هل الصوت يتتبع كلمة كلمة
  function highlight(rects: Rect[]) {
    window.dispatchEvent(new CustomEvent("reading", { detail: { page: target.current, rects } }));
  }

  function stop() {
    run.current++;
    speechSynthesis.cancel();
    audio.current?.pause();
    highlight([]);
    setStatus("off");
  }

  useEffect(() => {
    speechSynthesis.getVoices();
    return stop;
  }, [doc, page, lang, crop.x, crop.y, crop.w, crop.h]);

  function speakFrom(start: number, rate: number, voiceKey: string = whoRef.current) {
    rateRef.current = rate;
    const id = ++run.current;
    speechSynthesis.cancel();
    audio.current?.pause();
    audio.current = null;

    tracksWords.current = false;
    const person = PEOPLE[voiceKey];
    const all = chunks.current.flat().map((w) => w.text).join(" ");
    const code = /[\u0600-\u06FF]/.test(all) ? "ar" : "en";
    if (person.cloud && code === "ar" && window.tts) {
      void playCloud(start, rate, person.cloud, id);
      return;
    }
    const same = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(code));
    // الأصوات الطبيعية (Natural / Online) أوضح بكثير، فنقدمها
    const sorted = [...same].sort((a, b) => Number(/natural|online/i.test(b.name)) - Number(/natural|online/i.test(a.name)));
       const voice = sorted.find((v) => (person.female ? FEMALE : MALE).test(v.name)) || sorted[0];
    // نجهز كل المقاطع ونحطها في الطابور مرة وحدة عشان ما يوقف بينها
    queue.current = chunks.current.slice(start).map((chunk, offset) => {
      const texts = textsOf(chunk);
      const u = new SpeechSynthesisUtterance(texts.join(""));
      u.lang = voice?.lang || (code === "ar" ? "ar-SA" : "en-US");
      if (voice) u.voice = voice;
      u.pitch = code === "ar" ? 1 : person.pitch; // تغيير الطبقة يخرب الصوت العربي
      u.rate = person.rate * rate;
      u.volume = volumeRef.current / 100;
      u.onstart = () => {
        if (id !== run.current) return;
        index.current = start + offset;
        wordRef.current = 0;
        // أول كلمة بس، عشان ما تتحدد الجملة كلها عند كل نقطة
        highlight([box(chunk[0])]);
        // ولو الصوت ما يتتبع الكلمات، نظلل الجملة
        if (!tracksWords.current) {
          let moved = false;
          u.addEventListener("boundary", () => (moved = true), { once: true });
          setTimeout(() => {
            if (!moved && id === run.current && index.current === start + offset) highlight(chunk.map(box));
          }, 900);
        }
      };
      // إذا الصوت يدعمها، نظلل الكلمة اللي تنقال الحين
      u.onboundary = (e) => {
        if (id !== run.current || e.name !== "word") return;
        tracksWords.current = true;
        let end = 0;
        const n = texts.findIndex((t) => (end += t.length) > e.charIndex);
        if (n >= 0) { wordRef.current = n; highlight([box(chunk[n])]); }
      };
      u.onend = () => {
        if (id === run.current && start + offset === chunks.current.length - 1) finishPage();
      };
      u.onerror = () => {
        if (id === run.current) stop();
      };
      return u;
    });

    index.current = start;
    setStatus("on");
    queue.current.forEach((u) => speechSynthesis.speak(u));
  }

  // يكمل من نفس الكلمة بصوت ثاني
  function switchVoice(voiceKey: string) {
    const i = index.current;
    const chunk = chunks.current[i];
    if (!chunk) return;
    let word = wordRef.current;
    const player = audio.current;
    if (player && player.duration) {
      const texts = textsOf(chunk);
      const at = (player.currentTime / player.duration) * texts.join("").length;
      let end = 0;
      word = Math.max(0, texts.findIndex((t) => (end += t.length) > at));
    }
    chunks.current = [chunk.slice(word), ...chunks.current.slice(i + 1)];
    index.current = 0;
    wordRef.current = 0;
    speakFrom(0, rateRef.current, voiceKey);
  }

  // نقرأ الصفحة، ولو ضغطت على مكان فيها نبدأ من أقرب كلمة له
  async function start(num: number, point?: { x: number; y: number }, auto = false) {
    if (!doc) return;
    stop();
    target.current = num;
    const id = ++run.current;
    setStatus("loading");
    try {
      let words = await wordsFor(num);
      if (id !== run.current) return;
      if (point && words.length) {
        const distance = (w: Word) =>
          Math.max(w.x - point.x, 0, point.x - w.x - w.w) + Math.max(w.y - point.y, 0, point.y - w.y - w.h) * 4;
        let best = 0;
        words.forEach((w, i) => {
          if (distance(w) < distance(words[best])) best = i;
        });
        words = words.slice(best);
      }
      if (!words.length) {
        // صفحة بدون كلام وقت القراءة التلقائية: نتعداها (بحد أقصى 3)
        if (auto && emptyPages.current++ < 3) return finishPage();
        stop();
        return alert(rtl ? "ما لقيت كلام في الصفحة" : "No text on this page");
      }
      emptyPages.current = 0;
      chunks.current = split(words);
      speakFrom(0, rateRef.current);
    } catch (e) {
      console.error(e);
      if (id === run.current) stop();
    }
  }

  useEffect(() => {
    if (!autoNext.current) return;
    autoNext.current = false;
    void start(page, undefined, true);
  }, [page]);

  function toggle() {
    if (status !== "off") return stop();
    void start(page);
  }

  useEffect(() => {
    const onClick = (e: Event) => {
      const { page: num, x, y } = (e as CustomEvent).detail;
      if (num === page || num === page + 1) void start(num, { x, y });
    };
    window.addEventListener("read-from", onClick);
    return () => window.removeEventListener("read-from", onClick);
  });

  return (
    <>
      <span ref={anchor} hidden />
      <Settings
        rtl={rtl}
        style={style}
        who={who}
        onWho={(value) => {
          setWho(value);
          if (status === "on") switchVoice(value);
        }}
        speed={speed}
        onSpeed={(value) => {
          setSpeed(value);
          rateRef.current = value;
          if (audio.current) audio.current.playbackRate = value;
          else if (status === "on") switchVoice(who);
        }}
        volume={volume}
        onVolume={(v) => {
          setVolume(v);
          volumeRef.current = v;
          if (audio.current) audio.current.volume = v / 100;
        }}
        onVolumeCommit={() => {
          if (status === "on" && !audio.current) switchVoice(who);
        }}
      />
      <button type="button" onClick={toggle} style={style} className="rounded-lg px-3 py-1.5 text-sm">
        {status === "loading"
          ? rtl ? "⏳ جارٍ التجهيز..." : "⏳ Preparing..."
          : status === "on"
            ? rtl ? "إيقاف" : "Stop"
            : rtl ? "اقرأ لي" : "Read aloud"}
      </button>
    </>
  );
}