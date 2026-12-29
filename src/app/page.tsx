"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback, useLayoutEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

// ===================== TYPES =====================

type ThemeKey = "slate-gray" | "light-wood";

interface ThemeConfig {
  labelAr: string;
  labelEn: string;
  pageBg: string;
  headerBg: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  btnBg: string;
  btnText: string;
  sceneBg: string;
  wall: string;
  wood: string;
  trim: string;
  shadow: string;
}

interface BookItem {
  id: string;
  title: string;
  author: string;
  color: string;
  accent: string;
  coverUrl?: string;
  ribbon: string;
  progress: number;
  fileUrl?: string;
  fileType?: "pdf" | "epub";
}

// ===================== THEMES =====================

const THEMES: Record<ThemeKey, ThemeConfig> = {
  "light-wood": {
    labelAr: "خشبي",
    labelEn: "Wooden",
    pageBg: "#f0e8da",
    headerBg: "#e8ddc9",
    border: "#c8b290",
    text: "#33241a",
    muted: "#6f5a44",
    accent: "#6b431f",
    btnBg: "#6b431f",
    btnText: "#fbf5ea",
    sceneBg: "#d8c6a6",
    wall: "#d3c09e",
    wood: "#8b5a33",
    trim: "#5d3a1f",
    shadow: "#3a2615",
  },
  "slate-gray": {
    labelAr: "سموكي سلفر",
    labelEn: "Smoky Silver",
    pageBg: "#181a1d",
    headerBg: "#202327",
    border: "#3b4048",
    text: "#e6e8ec",
    muted: "#9fa6b2",
    accent: "#d8c7a3",
    btnBg: "#c4ab7c",
    btnText: "#181a1d",
    sceneBg: "#1d2024",
    wall: "#272b30",
    wood: "#494e56",
    trim: "#9ea4ad",
    shadow: "#0a0b0d",
  },
};

// ===================== BOOKS =====================

const BOOKS: BookItem[] = [];

// ===================== PDF WORKER =====================

async function getPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();
  return pdfjs;
}

// ===================== BOOK COVER =====================

async function extractCover(file: File): Promise<string | null> {
  const lower = file.name.toLowerCase();

  if (/\.(png|jpe?g|webp)$/i.test(lower)) {
    return URL.createObjectURL(file);
  }

  try {
    if (lower.endsWith(".pdf")) {
      const pdfjs = await getPdfJs();
      const task = pdfjs.getDocument({
        data: await file.arrayBuffer(),
      });
      const doc = await task.promise;
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 1.2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const image = canvas.toDataURL("image/jpeg", 0.85);
      void task.destroy();
      return image;
    }

    if (lower.endsWith(".epub")) {
      const epubModule = await import("epubjs");
      const epub = epubModule.default(await file.arrayBuffer());
      await epub.ready;
      const url = await epub.coverUrl();
      if (url) {
        const blob = await epub.archive.getBlob(url);
        if (blob) return URL.createObjectURL(blob);
      }
    }
  } catch (error) {
    console.error("Cover extraction error:", error);
  }

  return null;
}
// ===================== READING FEATURES =====================

const FEATURES: Array<[string, string, string]> = [
  ["translate", "Instant Translation", "الترجمة الفورية"],
  ["dictionary", "Personal Dictionary", "القاموس الشخصي"],
  ["pronunciation", "Pronunciation", "النطق الصوتي"],
  ["notes", "Reading Notes", "ملاحظات القراءة"],
];

// ===================== TEXTURES =====================

function makeCoverTex(book: BookItem): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 786;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (!ctx) return texture;

  // جلد الغلاف
  ctx.fillStyle = book.color;
  ctx.fillRect(0, 0, 512, 786);
  const shade = ctx.createLinearGradient(0, 0, 512, 0);
  shade.addColorStop(0, "rgba(0,0,0,0.45)");
  shade.addColorStop(0.08, "rgba(255,255,255,0.14)");
  shade.addColorStop(0.14, "rgba(0,0,0,0.15)");
  shade.addColorStop(0.55, "rgba(255,255,255,0.05)");
  shade.addColorStop(1, "rgba(0,0,0,0.3)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 512, 786);
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle = i % 2 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.05)";
    ctx.fillRect((i * 197) % 512, (i * 331) % 786, 2, 2);
  }

  // إطار مذهب وزوايا
  ctx.strokeStyle = book.accent;
  ctx.fillStyle = book.accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(46, 34, 432, 718);
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 50, 400, 686);
  const diamond = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.fill();
  };
  [[62, 50], [462, 50], [62, 736], [462, 736]].forEach(([x, y]) =>
    diamond(x, y, 16)
  );

  // العنوان بشكل مستقيم ومقسم على أسطر
  ctx.textAlign = "center";
  ctx.direction = /[\u0600-\u06FF]/.test(book.title) ? "rtl" : "ltr";
  ctx.font = "bold 54px Georgia, serif";
  const lines: string[] = [];
  for (const word of book.title.replace(/[_-]+/g, " ").split(/\s+/)) {
    const next = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && ctx.measureText(next).width <= 360) {
      lines[lines.length - 1] = next;
    } else lines.push(word);
  }
  const shown = lines.slice(0, 5);
  ctx.fillStyle = "#f6ead0";
  shown.forEach((line, i) =>
    ctx.fillText(line, 262, 280 + (i - (shown.length - 1) / 2) * 68, 370)
  );

  ctx.fillStyle = book.accent;
  ctx.fillRect(172, 492, 70, 2);
  ctx.fillRect(282, 492, 70, 2);
  diamond(262, 493, 10);

  ctx.font = "italic 30px Georgia, serif";
  ctx.fillText(book.author, 262, 650, 370);

  texture.needsUpdate = true;
  return texture;
}

function makeWoodTex(baseColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 1);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!ctx) return texture;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 170; i += 1) {
    const y = rand() * 512;
    const wave = 2 + rand() * 9;
    const phase = rand() * Math.PI * 2;
    ctx.strokeStyle =
      rand() > 0.3
        ? `rgba(40,20,8,${0.08 + rand() * 0.18})`
        : `rgba(255,228,190,${0.05 + rand() * 0.1})`;
    ctx.lineWidth = 0.5 + rand() * 2.5;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      ctx.lineTo(x, y + Math.sin((x / 512) * Math.PI * 2 + phase) * wave);
    }
    ctx.stroke();
  }
  texture.needsUpdate = true;
  return texture;
}
// ===================== BOOK 3D =====================

function Book3D({
  book,
  index,
  total,
  selectedIndex,
  onSelect,
  dim = false,
  arriving = false,
}: {
  book: BookItem;
  index: number;
  total: number;
  selectedIndex: number;
  onSelect: () => void;
  dim?: boolean;
  arriving?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const spinRef = useRef(0);
  const dragRef = useRef(false);
  const lastXRef = useRef(0);
  // كتب الرف التحتاني شفافة
const fade = { transparent: dim, opacity: dim ? 0.32 : 1 };

  const isSelected = selectedIndex === index;
  const hasSelection = selectedIndex !== -1;

  const fallbackTex = useMemo(() => makeCoverTex(book), [book]);
  const [coverTex, setCoverTex] = useState<THREE.Texture>(fallbackTex);

  // الكتاب الجديد يبدأ من فوق وقدام ثم يلف وينزل مكانه
  useLayoutEffect(() => {
    if (!arriving || !ref.current) return;
    ref.current.position.y = 2.8;
    ref.current.position.z = 2.4;
    ref.current.rotation.y = Math.PI * 1.5;
  }, [arriving]);

  useEffect(() => {
    if (!book.coverUrl) {
      setCoverTex(fallbackTex);
      return;
    }

    let active = true;
    let loaded: THREE.Texture | null = null;
    const loader = new THREE.TextureLoader();

    loader.load(
      book.coverUrl,
      (texture) => {
        if (!active) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        loaded = texture;
        setCoverTex(texture);
      },
      undefined,
      (error) => console.error("Texture loading error:", error)
    );

    return () => {
      active = false;
      loaded?.dispose();
    };
  }, [book.coverUrl, fallbackTex]);

  useEffect(() => {
    return () => {
      fallbackTex.dispose();
    };
  }, [fallbackTex]);

  useEffect(() => {
    if (!isSelected) {
      spinRef.current = 0;
      dragRef.current = false;
    }
  }, [isSelected]);

  const offsetFromSelected = index - selectedIndex;
  const shelfX = (index - (total - 1) / 2) * 1.27;
  const stackX = hasSelection
    ? isSelected
      ? 0
      : offsetFromSelected * 0.62 + (offsetFromSelected < 0 ? -0.62 : 0.62)
    : shelfX;

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;

    const t = 1 - Math.exp(-(arriving ? 3 : 8) * delta);
    // ارتفاعات متفاوتة قليلاً حتى يبان الرف طبيعي
    const hf =
      0.93 + (Array.from(book.id).reduce((n, c) => n + c.charCodeAt(0), 0) % 5) * 0.028;
    const targetY = isSelected ? -0.6 : 0.86 * (hf - 1);
    const targetZ = isSelected
      ? 2.15
      : hasSelection
        ? -0.35 - Math.abs(offsetFromSelected) * 0.14
        : 0;
    const targetRotY = isSelected
      ? spinRef.current
      : hasSelection
        ? offsetFromSelected < 0
          ? Math.PI * 0.55
          : -Math.PI * 0.55
        : 0;
    const targetScale = isSelected ? 1.22 : hasSelection ? 0.9 : 1.08;

    group.position.x += (stackX - group.position.x) * t;
    group.position.y += (targetY - group.position.y) * t;
    group.position.z += (targetZ - group.position.z) * t;
    group.rotation.y += (targetRotY - group.rotation.y) * t;
    const size = group.scale.x + (targetScale - group.scale.x) * t;
    group.scale.set(size, size * hf, size);
  });

  const w = 1.12;
  const h = 1.72;
  const d = 0.44;

  return (
    <group
      ref={ref}
      position={[shelfX, 0, 0]}
      rotation={[0, 0, 0]}
      onPointerDown={(e) => {
        if (!isSelected) return;
        e.stopPropagation();
        dragRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!isSelected || !dragRef.current) return;
        e.stopPropagation();
        spinRef.current += (e.clientX - lastXRef.current) * 0.012;
        lastXRef.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (!dragRef.current) return;
        e.stopPropagation();
        dragRef.current = false;
      }}
      onPointerLeave={() => {
        dragRef.current = false;
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {/* BOOK BODY */}
      <mesh position={[0.02, 0, 0]} castShadow={!dim} receiveShadow>
        <boxGeometry args={[w - 0.06, h - 0.06, d - 0.06]} />
        <meshStandardMaterial {...fade} color="#e7dcc6" roughness={0.9} />
      </mesh>

      {/* FRONT COVER */}
      <mesh position={[0, 0, d / 2]} castShadow={!dim} receiveShadow>
        <boxGeometry args={[w, h, 0.035]} />
        <meshStandardMaterial
          {...fade}
          map={coverTex}
          emissive="#ffffff"
          emissiveMap={coverTex}
          emissiveIntensity={0.18}
          roughness={0.62}
        />
      </mesh>

      {/* BACK COVER */}
      <mesh position={[0, 0, -d / 2]} castShadow={!dim} receiveShadow>
        <boxGeometry args={[w, h, 0.04]} />
        <meshStandardMaterial {...fade} color={book.color} roughness={0.72} />
      </mesh>

      {/* BOOK EDGE */}
      <mesh position={[-w / 2, 0, 0]} castShadow={!dim} receiveShadow>
        <boxGeometry args={[0.055, h, d + 0.02]} />
        <meshStandardMaterial {...fade} color={book.color} roughness={0.72} />
      </mesh>

      {/* RIBBON */}
      <mesh position={[0.2, h / 2 + 0.04, 0]}>
        <boxGeometry args={[0.1, 0.11, 0.02]} />
        <meshStandardMaterial {...fade} color={book.ribbon} roughness={0.8} />
      </mesh>
    </group>
  );
} // ===================== LIBRARY SCENE =====================

const GAP = 2.35; // المسافة بين الرفين

// كل الرفوف تبقى محملة، وبس نحركها
function ShelfRig({ shelf, children }: { shelf: number; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const [start] = useState(shelf * GAP);
  useFrame((_, delta) => {
    const rig = ref.current;
    if (!rig) return;
    rig.position.y = THREE.MathUtils.damp(rig.position.y, shelf * GAP, 5, Math.min(delta, 1 / 30));
    rig.children.forEach((child) => {
      const y = rig.position.y + child.position.y;
      child.visible = y < GAP - 0.15 && y > -GAP * 1.5;
    });
  });
  return <group ref={ref} position={[0, start, 0]}>{children}</group>;
}

function LibraryScene({
  allBooks,
  selectedId,
  onSelect,
  theme,
  shelf,
  arrivalId,
  onLower,
}: {
  allBooks: BookItem[];
  books: BookItem[];
  lower: BookItem[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  theme: ThemeConfig;
  shelf: number;
  arrivalId: string | null;
  onLower: () => void;
}) {
  const woodTex = useMemo(() => makeWoodTex(theme.wood), [theme.wood]);

  useEffect(() => {
    return () => woodTex.dispose();
  }, [woodTex]);

  const rows = Array.from(
    { length: Math.max(2, Math.ceil(allBooks.length / PER_SHELF)) },
    (_, i) => allBooks.slice(i * PER_SHELF, (i + 1) * PER_SHELF)
  );

  return (
    <>
      <color attach="background" args={[theme.sceneBg]} />
      <ambientLight intensity={0.78} />
      <directionalLight position={[4, 6, 6]} intensity={1.35} castShadow />

      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.35} position={[0, 5, 4]} rotation={[Math.PI / 3, 0, 0]} scale={[14, 4, 1]} />
      </Environment>

      <mesh position={[0, -1.2, -1.35]} receiveShadow>
        <boxGeometry args={[56, 24, 0.25]} />
        <meshStandardMaterial color={theme.wall} roughness={0.95} />
      </mesh>

      <ShelfRig shelf={shelf}>
        {rows.map((row, r) => {
          const current = r === shelf;
          const selectedIndex = current ? row.findIndex((b) => b.id === selectedId) : -1;
          return (
            <group key={r} position={[0, -r * GAP, 0]}>
              <group position={[0, 0.05, 0]}>
                {row.map((book, i) => (
                  <Book3D
                    key={book.id}
                    book={book}
                    index={i}
                    total={row.length}
                    selectedIndex={selectedIndex}
                    dim={!current}
                    arriving={book.id === arrivalId}
                    onSelect={() =>
                      current ? onSelect(selectedId === book.id ? null : book.id) : onLower()
                    }
                  />
                ))}
              </group>
              <mesh position={[0, -1.04, 0]} receiveShadow>
                <boxGeometry args={[56, 0.28, 2.9]} />
                <meshStandardMaterial map={woodTex} roughness={0.82} />
              </mesh>
              <mesh position={[0, -1.16, 1.4]}>
                <boxGeometry args={[56, 0.08, 0.1]} />
                <meshStandardMaterial color={theme.trim} roughness={0.45} metalness={0.2} />
              </mesh>
            </group>
          );
        })}
      </ShelfRig>
    </>
  );
}

// ===================== ثيمات الورق =====================

type Paper = "classic" | "old" | "clean" | "night";

const PAPERS: Record<
  Paper,
  { ar: string; en: string; bg: string; ink: string; btn: string; dark?: boolean }
> = {
  classic: { ar: "كلاسيكي", en: "Classic", bg: "#f3e9d2", ink: "#3a2a18", btn: "#7c5a34" },
  old: { ar: "أصفر قديم", en: "Old yellow", bg: "#dfc27d", ink: "#3d2508", btn: "#6e4a1c" },
  clean: { ar: "مرتب", en: "Clean", bg: "#ffffff", ink: "#222222", btn: "#333333" },
  night: { ar: "ليلي", en: "Night", bg: "#161616", ink: "#dddddd", btn: "#3a3a3a", dark: true },
};

function drawPaper(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  paper: Paper,
  seed: number
) {
  ctx.fillStyle = PAPERS[paper].bg;
  ctx.fillRect(0, 0, w, h);
  if (paper !== "old") return;

  // عشوائية ثابتة: كل صفحة لها شكلها ولا يتغير
  let s = seed * 9973 + 17;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;

  // أطراف داكنة
  const g = ctx.createRadialGradient(
    w / 2, h / 2, w * 0.3, w / 2, h / 2, h * 0.75
  );
  g.addColorStop(0, "rgba(120,80,30,0)");
  g.addColorStop(1, "rgba(110,65,20,0.45)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // شقوق تبدأ من الأطراف
  ctx.strokeStyle = "rgba(90,50,15,0.55)";
  for (let i = 0; i < 9; i++) {
    const left = i % 2 === 0;
    let x = left ? 0 : w;
    let y = rand() * h;
    for (let j = 0; j < 14; j++) {
      ctx.lineWidth = Math.max(0.5, (w / 500) * (1 - j / 14));
      ctx.beginPath();
      ctx.moveTo(x, y);
      x += (left ? 1 : -1) * rand() * w * 0.014;
      y += (rand() - 0.5) * w * 0.025;
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }
}

// ===================== قراءة كلمات الصفحة =====================

let ocrLoading: Promise<any> | null = null;
const workers: Record<string, Promise<any>> = {};

function loadOcr() {
  if (!ocrLoading) {
    ocrLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
      script.onload = () => resolve((window as any).Tesseract);
      script.onerror = () => {
        ocrLoading = null;
        reject(new Error("OCR failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return ocrLoading;
}

async function readWords(canvas: HTMLCanvasElement, lang: string) {
  if (!workers[lang]) {
    workers[lang] = loadOcr().then((t) => t.createWorker(lang));
    workers[lang].catch(() => delete workers[lang]);
  }
  const worker = await workers[lang];
  const { data } = await worker.recognize(canvas);
  return (data.words as any[]).map((w) => ({
    text: w.text as string,
    x: (w.bbox.x0 / canvas.width) * 100,
    y: (w.bbox.y0 / canvas.height) * 100,
    w: ((w.bbox.x1 - w.bbox.x0) / canvas.width) * 100,
    h: ((w.bbox.y1 - w.bbox.y0) / canvas.height) * 100,
  }));
}

type Word = Awaited<ReturnType<typeof readWords>>[number];

// ===================== قص الهوامش البيضاء =====================

type Crop = { x: number; y: number; w: number; h: number };
const FULL: Crop = { x: 0, y: 0, w: 1, h: 1 };

// نحسب مكان الكتابة من عدة صفحات حتى يبقى حجم الخط ثابت
async function findCrop(pdf: any): Promise<Crop> {
  let left = 1, top = 1, right = 0, bottom = 0;

  for (let i = 1; i <= 8; i++) {
    const n = Math.min(pdf.numPages, Math.max(2, Math.round((pdf.numPages * i) / 9)));
    const page = await pdf.getPage(n);
    const viewport = page.getViewport({
      scale: 240 / page.getViewport({ scale: 1 }).width,
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        if (px[(y * canvas.width + x) * 4] < 200) {
          left = Math.min(left, x / canvas.width);
          right = Math.max(right, (x + 1) / canvas.width);
          top = Math.min(top, y / canvas.height);
          bottom = Math.max(bottom, (y + 1) / canvas.height);
        }
      }
    }
  }

  if (right <= left || bottom <= top) return FULL;
  const x = Math.max(0, left - 0.03);
  const y = Math.max(0, top - 0.02);
  return {
    x,
    y,
    w: Math.min(1, right + 0.03) - x,
    h: Math.min(1, bottom + 0.02) - y,
  };
}
// ===================== صفحة واحدة من الكتاب =====================

type Rect = { x: number; y: number; w: number; h: number };

interface Mark {
  id: string;
  kind: "word" | "note";
  page: number;
  text: string;
  translation: string;
  note: string;
  rects: Rect[];
}

function PdfPage({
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
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ready, setReady] = useState(0);
  const [words, setWords] = useState<Word[] | null>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [failed, setFailed] = useState(false);
  const dragging = useRef(false);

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
  const nearest = (e: React.PointerEvent) => {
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
      className="relative shrink-0"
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

// خدمة الترجمة المجانية تقبل نصاً قصيراً، فنقسمه
async function translateLong(text: string) {
  const from = /[\u0600-\u06FF]/.test(text) ? "ar" : "en";
  const to = from === "ar" ? "en" : "ar";
  const parts: string[] = [""];
  for (const word of text.split(/\s+/)) {
    const next = `${parts[parts.length - 1]} ${word}`.trim();
    if (new TextEncoder().encode(next).length > 450) parts.push(word);
    else parts[parts.length - 1] = next;
  }

  const results: string[] = [];
  for (const q of parts) {
    const res = await fetch(
      "https://api.mymemory.translated.net/get?" +
        new URLSearchParams({ q, langpair: `${from}|${to}` })
    );
    const data = await res.json();
    if (Number(data.responseStatus) !== 200) throw new Error("translate");
    results.push(data.responseData.translatedText);
  }
  return results.join(" ");
}
// ===================== BOOK READER =====================

interface BookReaderProps {
  url: string;
  title: string;
  rtl: boolean;
  theme: {
    headerBg: string;
    pageBg: string;
    border: string;
    text: string;
    accent: string;
    btnBg: string;
    btnText: string;
  };
  onClose: () => void;
  onProgress: (percent: number) => void;
  addons: string[];
}

const ARABIC = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

function BookReader({ url, title, rtl, theme, addons, onClose, onProgress }: BookReaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [paper, setPaper] = useState<Paper>("classic");
  const [spread, setSpread] = useState(false);
  const [bookRtl, setBookRtl] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<{
    text: string; x: number; y: number; page: number; rects: Rect[];
  } | null>(null);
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

  const total = doc?.numPages ?? 0;
  const saveKey = `timeless:${title}`;

  // تحميل الكتاب والرجوع لآخر صفحة
  useEffect(() => {
    let cancelled = false;
    let task: any;

    (async () => {
      try {
        const pdfjs = await getPdfJs();
        if (cancelled) return;

        const base = `https://unpkg.com/pdfjs-dist@${pdfjs.version}`;
        task = pdfjs.getDocument({
          url,
          cMapUrl: `${base}/cmaps/`,
          cMapPacked: true,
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

  function speak(text: string) {
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = /[\u0600-\u06FF]/.test(text) ? "ar-SA" : "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voice);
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
          <h2 dir="auto" className="classic text-lg truncate flex-1 min-w-32" style={{ color: skin.ink }}>
            {title}
          </h2>
          <select value={paper} onChange={(e) => setPaper(e.target.value as Paper)} style={btn} className={small}>
            {(Object.keys(PAPERS) as Paper[]).map((k) => (
              <option key={k} value={k} style={{ backgroundColor: skin.bg, color: skin.ink }}>
                {rtl ? PAPERS[k].ar : PAPERS[k].en}
              </option>
            ))}
          </select>
          <button style={btn} className={small} onClick={() => setZoom((z) => Math.max(0.8, z - 0.1))}>
            أ−
          </button>
          <button style={btn} className={small} onClick={() => setZoom((z) => Math.min(1.8, z + 0.1))}>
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
            {spread ? (rtl ? "صفحة واحدة" : "One page") : rtl ? "صفحتين" : "Two pages"}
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
            <button style={btn} className={small} onClick={() => setListOpen(!listOpen)}>
              {rtl ? "قاموس الكتاب" : "Book dictionary"} ({shownMarks.length})
            </button>
          )}
          <button style={btn} className={small} onClick={toggleFull}>
            {full ? (rtl ? "تصغير" : "Exit full screen") : rtl ? "ملء الشاشة" : "Full screen"}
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
          style={{ scrollbarColor: "#333 #000", colorScheme: "dark" }}
          onScroll={() => setPicked(null)}
        >
          {error && <p className="text-center text-red-400">{error}</p>}
          {!doc && !error && (
            <p className="text-center">{rtl ? "جارٍ التحميل..." : "Loading..."}</p>
          )}
          {doc && area.w > 0 && (
            <div dir={bookRtl ? "rtl" : "ltr"} className="flex justify-center items-start gap-6 w-max min-w-full">
              {(pair ? [page, page + 1] : [page]).map((n) => (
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
                  lang={bookRtl ? "ara" : "eng"}
                  rtl={rtl}
                  onPick={(t, x, y, pg, r) => void showPicked(t, x, y, pg, r)}
                />
              ))}
            </div>
          )}
        </div>

        {doc && (
          <>
            <div className="h-1.5 shrink-0" style={{ backgroundColor: skin.btn + "33" }}>
              <div className="h-full transition-all" style={{ width: `${percent}%`, backgroundColor: skin.btn }} />
            </div>
            <div
              className="flex items-center justify-between gap-3 p-3 border-t shrink-0"
              style={{ borderColor: skin.btn + "55" }}
            >
              <button style={btn} className="rounded-lg px-5 py-2 disabled:opacity-30" disabled={page === 0} onClick={() => go(-1)}>
                {rtl ? "السابق" : "Previous"}
              </button>
              <div className="flex items-center justify-center gap-3 flex-wrap text-sm">
                <span dir="ltr">{label} / {total}</span>
                <span>{rtl ? `التقدم ${percent}%` : `${percent}% read`}</span>
                <button style={btn} className={small} onClick={saveProgress}>
                  {saved ? (rtl ? "تم الحفظ ✓" : "Saved ✓") : rtl ? "حفظ التقدم" : "Save progress"}
                </button>
                {mark !== null && mark !== page && (
                  <button className="underline" onClick={() => setPage(Math.min(mark, total - 1))}>
                    {rtl ? `ارجع للمحفوظ (${mark + 1})` : `Go to saved (${mark + 1})`}
                  </button>
                )}
              </div>
              <button style={btn} className="rounded-lg px-5 py-2 disabled:opacity-30" disabled={lastIndex >= total - 1} onClick={() => go(1)}>
                {rtl ? "التالي" : "Next"}
              </button>
            </div>
          </>
        )}

        {picked && (
          <div
            className="absolute z-50 w-80 max-h-[340px] overflow-auto rounded-xl border p-3 shadow-2xl text-sm"
            style={{ left: picked.x, top: picked.y, backgroundColor: skin.bg, borderColor: skin.btn, color: skin.ink }}
          >
            <p dir="auto" className="opacity-70 line-clamp-3">{picked.text}</p>
            {canTranslate && (
              <p dir="auto" className="my-2 text-base font-semibold">
                {translation || (rtl ? "جارٍ الترجمة..." : "Translating...")}
              </p>
            )}
            {canNote && (
              <textarea
                dir="auto"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={rtl ? "ملاحظتك (اختياري)" : "Your note (optional)"}
                className="w-full rounded-lg p-2 my-2 bg-white text-black"
              />
            )}
            <div className="flex gap-2 flex-wrap">
              {canSaveWords && (
                <button style={btn} className={small} onClick={() => addMark("word")}>
                  {rtl ? "حفظ بالقاموس" : "Add to dictionary"}
                </button>
              )}
              {canNote && (
                <button style={btn} className={small} onClick={() => addMark("note")}>
                  {rtl ? "تظليل وحفظ" : "Highlight & save"}
                </button>
              )}
              {canSpeak && (
                <button style={btn} className={small} onClick={() => speak(picked.text)}>
                  {rtl ? "نطق" : "Pronounce"}
                </button>
              )}
              <button style={btn} className={small} onClick={() => void navigator.clipboard.writeText(picked.text)}>
                {rtl ? "نسخ" : "Copy"}
              </button>
              <button className={small} onClick={() => setPicked(null)}>✕</button>
            </div>
          </div>
        )}

        {listOpen && (canSaveWords || canNote) && (
          <div
            className="absolute z-40 top-16 bottom-20 end-3 w-80 max-w-[90%] overflow-auto rounded-xl border p-3 shadow-2xl text-sm"
            style={{ backgroundColor: skin.bg, borderColor: skin.btn, color: skin.ink }}
          >
            <div className="flex justify-between items-center mb-2">
              <strong>{rtl ? "قاموس الكتاب" : "Book dictionary"}</strong>
              <button onClick={() => setListOpen(false)}>✕</button>
            </div>
            {!shownMarks.length && (
              <p className="py-4">
                {rtl ? "حدد نص من الكتاب واحفظه، ويطلع لك هنا." : "Select text in the book and save it to see it here."}
              </p>
            )}
            {[...shownMarks]
              .sort((x, y) => x.page - y.page)
              .map((m) => (
                <div key={m.id} className="flex gap-2 border-t py-2" style={{ borderColor: skin.btn + "55" }}>
                  <button
                    className="flex-1 text-start hover:opacity-70"
                    onClick={() => {
                      setPage(m.page);
                      setListOpen(false);
                    }}
                  >
                    <div dir="auto" className="font-semibold">{m.text}</div>
                    {m.translation && <div dir="auto">{m.translation}</div>}
                    {m.note && <div dir="auto" className="italic">{m.note}</div>}
                    <div className="opacity-60 text-xs">
                      {m.kind === "note" ? (rtl ? "ملاحظة" : "Note") : rtl ? "قاموس" : "Word"}
                      {" · "}
                      {rtl ? `صفحة ${m.page + 1}` : `Page ${m.page + 1}`}
                    </div>
                  </button>
                  <button aria-label={rtl ? "حذف" : "Delete"} onClick={() => storeMarks(marks.filter((x) => x.id !== m.id))}>
                    ✕
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ===================== تخزين الكتب في المتصفح =====================

interface SavedBook {
  id: string;
  title: string;
  author: string;
  fileType: "pdf" | "epub";
  file: Blob;
  cover: Blob | null;
}

function booksDb<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("timeless-books", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("books", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("books", mode);
      const request = action(tx.objectStore("books"));
      tx.oncomplete = () => {
        open.result.close();
        resolve(request.result);
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}

function toBookItem(saved: SavedBook): BookItem {
  let progress = 0;
  try {
    progress = Number(localStorage.getItem(`timeless:${saved.title}:progress`)) || 0;
  } catch {}
  return {
    id: saved.id,
    title: saved.title,
    author: saved.author,
    color: "#4b3325",
    accent: "#d4b779",
    ribbon: "#9b2c2c",
    coverUrl: saved.cover ? URL.createObjectURL(saved.cover) : undefined,
    fileUrl: URL.createObjectURL(saved.file),
    fileType: saved.fileType,
    progress,
  };
}

// البحث يتجاهل التشكيل وأشكال الهمزة
const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

// بصمة الملف لكشف المكرر
const fileHash = async (blob: Blob) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()))).join();

const PER_SHELF = 6;
const DEFAULT_ADDONS = ["translate", "dictionary", "pronunciation", "notes"];

type Upload = {
  key: string;
  name: string;
  status: "loading" | "done" | "exists" | "error";
  cover?: string;
};

// ===================== HOME =====================

export default function Home() {
  const [books, setBooks] = useState<BookItem[]>(BOOKS);
  const [selected, setSelected] = useState<string | null>(null);
  const [lang, setLang] = useState<"en" | "ar">("ar");
  const [themeKey, setThemeKey] = useState<ThemeKey>("slate-gray");
  const [page, setPage] = useState<"home" | "addons">("home");
  const [addons, setAddons] = useState<string[]>(DEFAULT_ADDONS);
  const [readerOpen, setReaderOpen] = useState(false);

  // TRANSLATION
  const [translateOpen, setTranslateOpen] = useState(false);
  const [translateInput, setTranslateInput] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [translateLoading, setTranslateLoading] = useState(false);
  const [translateError, setTranslateError] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("ar");

  const rtl = lang === "ar";
  const theme = THEMES[themeKey];
  const [shelf, setShelf] = useState(0);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [arrivalId, setArrivalId] = useState<string | null>(null);
  const [shelfNames, setShelfNames] = useState<Record<number, string>>({});
  const wheelAt = useRef(0);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("timeless:addons");
      
      setShelfNames(JSON.parse(localStorage.getItem("timeless:shelf-names") || "{}"));
    } catch {}
  }, []);

  useEffect(() => {
    if (!arrivalId) return;
    const timer = setTimeout(() => setArrivalId(null), 2200);
    return () => clearTimeout(timer);
  }, [arrivalId]);

  const shelfCount = Math.max(1, Math.ceil(books.length / PER_SHELF));
  const shelfBooks = books.slice(shelf * PER_SHELF, (shelf + 1) * PER_SHELF);
  const nextShelf = (shelf + 1) % shelfCount;
  const lowerBooks =
    shelfCount > 1 ? books.slice(nextShelf * PER_SHELF, (nextShelf + 1) * PER_SHELF) : [];
  const shelfName = shelfNames[shelf] || (rtl ? `الرف ${shelf + 1}` : `Shelf ${shelf + 1}`);
  const selectedIndex = books.findIndex((book) => book.id === selected);
  const selectedBook = selectedIndex !== -1 ? books[selectedIndex] : null;

  const results = query.trim()
    ? books.filter((b) => normalize(`${b.title} ${b.author}`).includes(normalize(query.trim())))
    : books;

  // استرجاع الكتب المحفوظة
  useEffect(() => {
    async function load() {
      const saved = await booksDb<SavedBook[]>("readonly", (store) => store.getAll());
      setBooks((prev) => [
        ...prev,
        ...saved.filter((item) => !prev.some((b) => b.id === item.id)).map(toBookItem),
      ]);

      for (const item of saved) {
        if (item.cover || item.fileType !== "pdf") continue;
        const image = await extractCover(new File([item.file], `${item.title}.pdf`));
        if (!image) continue;
        const cover = await (await fetch(image)).blob();
        await booksDb("readwrite", (store) => store.put({ ...item, cover }));
        const coverUrl = URL.createObjectURL(cover);
        setBooks((prev) => prev.map((b) => (b.id === item.id ? { ...b, coverUrl } : b)));
      }
    }
    load().catch((e) => console.error("Load books error:", e));
  }, []);

  // الانتقال لرف الكتاب المطلوب
  useEffect(() => {
    if (!focusId) return;
    const index = books.findIndex((b) => b.id === focusId);
    if (index === -1) return;
    setShelf(Math.floor(index / PER_SHELF));
    setSelected(focusId);
    setFocusId(null);
  }, [focusId, books]);

  const goShelf = (n: number) => {
    setSelected(null);
    setShelf((v) => (v + n + shelfCount) % shelfCount);
  };

  function renameShelf() {
    const name = prompt(rtl ? "اسم الرف" : "Shelf name", shelfName);
    if (name === null) return;
    const next = { ...shelfNames, [shelf]: name.trim() };
    setShelfNames(next);
    try {
      localStorage.setItem("timeless:shelf-names", JSON.stringify(next));
    } catch {}
  }

  async function removeBook(id: string) {
    if (!confirm(rtl ? "تبي تحذف الكتاب؟" : "Delete this book?")) return;
    try {
      await booksDb("readwrite", (store) => store.delete(id));
    } catch (e) {
      console.error(e);
      return;
    }
    setSelected(null);
    setShelf(0);
    setBooks((prev) => prev.filter((b) => b.id !== id));
  }

  // BOOK NAVIGATION
  const stepBook = useCallback(
    (dir: -1 | 1) => {
      if (!books.length) return;
      const next =
        selectedIndex === -1
          ? shelf * PER_SHELF
          : (selectedIndex + dir + books.length) % books.length;
      setShelf(Math.floor(next / PER_SHELF));
      setSelected(books[next].id);
    },
    [books, selectedIndex, shelf]
  );

  // KEYBOARD (القارئ له أزراره الخاصة)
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
      if (e.key === "ArrowRight") stepBook(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") stepBook(rtl ? 1 : -1);
      if (e.key === "Escape") {
        setSelected(null);
        setTranslateOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [page, rtl, stepBook, readerOpen, shelfCount]);

  // UPLOAD
  async function handleFiles(files?: FileList | null) {
    if (!files?.length) return;

    const supportedFiles = Array.from(files).filter((file) => /\.(pdf|epub)$/i.test(file.name));
    const queue: Upload[] = supportedFiles.map((file, i) => ({
      key: `${Date.now()}-${i}`,
      name: file.name.replace(/\.(pdf|epub)$/i, ""),
      status: "loading",
    }));
    setUploads(queue);
    const update = (key: string, patch: Partial<Upload>) =>
      setUploads((list) => list.map((u) => (u.key === key ? { ...u, ...patch } : u)));

    // نطلب من المتصفح ما يمسح الكتب لحاله
    void navigator.storage?.persist?.();

    for (const [i, file] of supportedFiles.entries()) {
      const { key, name } = queue[i];
      try {
        // هل الكتاب موجود من قبل؟ بالاسم أو بنفس محتوى الملف
        const stored = await booksDb<SavedBook[]>("readonly", (s) => s.getAll()).catch(
          () => [] as SavedBook[]
        );
        let twin = stored.find((s) => normalize(s.title) === normalize(name));
        if (!twin) {
          for (const s of stored.filter((s) => s.file.size === file.size)) {
            if ((await fileHash(s.file)) === (await fileHash(file))) {
              twin = s;
              break;
            }
          }
        }
        if (twin) {
          update(key, {
            status: "exists",
            cover: twin.cover ? URL.createObjectURL(twin.cover) : undefined,
          });
          continue;
        }

        const coverUrl = await extractCover(file);
        const extension = file.name.split(".").pop()?.toLowerCase();

        const saved: SavedBook = {
          id: `${Date.now()}-` + Math.random().toString(36).slice(2, 8),
          title: name,
          author: rtl ? "مكتبتك" : "Your Library",
          fileType: extension as "pdf" | "epub",
          file,
          cover: coverUrl ? await (await fetch(coverUrl)).blob() : null,
        };

        try {
          await booksDb("readwrite", (store) => store.put(saved));
        } catch (e) {
          console.error(e);
          alert(
            rtl
              ? "ما قدرنا نحفظ الكتاب (ممكن المساحة ممتلئة)، بيختفي بعد التحديث."
              : "Could not save the book. It will disappear on reload."
          );
        }

        const item = toBookItem(saved);
        setBooks((prev) => {
          setShelf(Math.floor(prev.length / PER_SHELF));
          return [...prev, item];
        });
        setSelected(null);
        setArrivalId(saved.id);
        setPage("home");
        update(key, { status: "done", cover: item.coverUrl });
      } catch (error) {
        console.error("Upload error:", error);
        update(key, { status: "error" });
      }
    }
  }

  // OPEN READER
  function openReader(book: BookItem) {
    if (!book.fileUrl || book.fileType !== "pdf") {
      alert(rtl ? "أضف كتاب PDF لقراءته." : "Upload a PDF to read it.");
      return;
    }
    setReaderOpen(true);
  }

  // TRANSLATE
  async function translateText() {
    const text = translateInput.trim();
    if (!text) return;

    setTranslateLoading(true);
    setTranslateError("");
    setTranslatedText("");

    try {
      const from =
        sourceLang !== "auto" ? sourceLang : /[\u0600-\u06FF]/.test(text) ? "ar" : "en";
      const to = from !== targetLang ? targetLang : from === "ar" ? "en" : "ar";

      const response = await fetch(
        "https://api.mymemory.translated.net/get?" +
          new URLSearchParams({ q: text, langpair: `${from}|${to}` })
      );
      if (!response.ok) throw new Error("Translation failed");

      const data = await response.json();
      if (data.responseStatus !== 200) throw new Error("Translation unavailable");

      setTranslatedText(data.responseData.translatedText);
    } catch {
      setTranslateError(
        rtl ? "تعذرت الترجمة، حاول مرة أخرى." : "Translation failed. Please try again."
      );
    } finally {
      setTranslateLoading(false);
    }
  }
  return (
    <main
      dir={rtl ? "rtl" : "ltr"}
      style={{ backgroundColor: theme.pageBg, color: theme.text }}
      className={page === "home" ? "h-screen flex flex-col overflow-hidden" : "min-h-screen flex flex-col"}
    >
      <style>{`
        .glass {
          background: color-mix(in srgb, currentColor 6%, transparent);
          border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
          border-radius: 999px;
          backdrop-filter: blur(10px);
        }
      `}</style>

      {/* لوحة الرفع */}
      {uploads.length > 0 && (
        <div
          role="status"
          style={{ backgroundColor: theme.headerBg + "cc", borderColor: theme.border, color: theme.text }}
          className="fixed bottom-4 right-4 z-[120] w-80 max-w-[90vw] rounded-3xl border p-4 shadow-2xl backdrop-blur-md"
        >
          <div className="flex items-center gap-3 text-sm">
            <strong className="flex-1">
              {uploads.some((u) => u.status === "loading")
                ? rtl ? "جارٍ الرفع..." : "Uploading..."
                : rtl ? "انتهى الرفع" : "Upload complete"}
            </strong>
            <span dir="ltr">
              ✓ {uploads.filter((u) => u.status === "done").length} · ⚠{" "}
              {uploads.filter((u) => u.status === "exists" || u.status === "error").length}
            </span>
            <button aria-label={rtl ? "إغلاق" : "Close"} onClick={() => setUploads([])}>✕</button>
          </div>
          <div className="h-1 my-3 rounded-full" style={{ backgroundColor: theme.border }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                backgroundColor: theme.accent,
                width: `${(uploads.filter((u) => u.status !== "loading").length / uploads.length) * 100}%`,
              }}
            />
          </div>
          <div className="flex gap-3 overflow-x-auto">
            {uploads.map((u) => (
              <div key={u.key} className="w-24 shrink-0 text-center text-xs">
                <div
                  className={`mx-auto w-20 h-28 rounded border bg-cover bg-center ${
                    u.status === "loading" ? "animate-pulse" : ""
                  } ${u.status === "exists" ? "border-dashed opacity-70" : ""}`}
                  style={{ borderColor: theme.accent, backgroundImage: u.cover ? `url(${u.cover})` : undefined }}
                />
                <div dir="auto" className="truncate mt-2">{u.name}</div>
                <div style={{ color: theme.accent }}>
                  {u.status === "done" && (rtl ? "وصل ✓" : "Added ✓")}
                  {u.status === "exists" && (rtl ? "موجود من قبل" : "Already here")}
                  {u.status === "error" && (rtl ? "فشل الرفع" : "Failed")}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HEADER */}
      <header
        style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
        className="border-b px-4 md:px-8 py-3 flex items-center justify-between gap-3 flex-wrap shrink-0 z-30"
      >
        <button
          onClick={() => {
            setPage("home");
            setSelected(null);
          }}
          style={{ color: theme.text }}
          className="glass text-start px-6 py-2"
        >
          <div style={{ color: theme.accent }} className="classic text-2xl md:text-3xl tracking-[.16em]">
            TIMELESS
          </div>
          <div style={{ color: theme.muted }} className="text-[8px] tracking-[.3em] mt-1">
            READ · LEARN · REMEMBER
          </div>
        </button>

        <nav className="flex items-center gap-2 flex-wrap">
          {(["home"] as const).map((target) => (
            <button
              key={target}
              onClick={() => {
                setPage(target);
                setSelected(null);
                setReaderOpen(false);
              }}
              style={{ color: page === target ? theme.accent : theme.muted }}
              className="glass px-4 py-2 text-sm hover:opacity-75"
            >
              {target === "home" ? (rtl ? "الرئيسية" : "Home") : rtl ? "الإضافات" : "Add-ons"}
            </button>
          ))}

          <label style={{ color: theme.muted }} className="glass px-4 py-2 text-sm cursor-pointer hover:opacity-75">
            {rtl ? "أضف كتابك" : "Add Your Book"}
            <input
              type="file"
              multiple
              accept=".pdf,.epub"
              className="hidden"
              onChange={(e) => {
                const input = e.currentTarget;
                void handleFiles(input.files).then(() => (input.value = ""));
              }}
            />
          </label>

          <button
            onClick={() => {
              setPage("home");
              setQuery("");
              setSearchOpen(true);
            }}
            style={{ color: theme.muted }}
            className="glass px-4 py-2 text-sm hover:opacity-75"
          >
            {rtl ? "بحث" : "Search"}
          </button>

          
        </nav>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={themeKey}
            onChange={(e) => setThemeKey(e.target.value as ThemeKey)}
            style={{ color: theme.accent, colorScheme: themeKey === "light-wood" ? "light" : "dark" }}
            className="glass px-3 py-2 text-sm cursor-pointer"
          >
            {(Object.keys(THEMES) as ThemeKey[]).map((k) => (
              <option key={k} value={k} style={{ backgroundColor: theme.headerBg }}>
                {rtl ? THEMES[k].labelAr : THEMES[k].labelEn}
              </option>
            ))}
          </select>

          <button
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            style={{ color: theme.accent }}
            className="glass px-4 py-2 text-xs"
          >
            {rtl ? "English" : "عربي"}
          </button>
        </div>
      </header>

      {/* SEARCH */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 flex items-start justify-center p-4 pt-24"
          onClick={() => setSearchOpen(false)}
        >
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
                  onClick={() => {
                    setFocusId(b.id);
                    setSearchOpen(false);
                  }}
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
      )}

      {/* TRANSLATION MODAL */}
      {translateOpen && (
        <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4">
          <div
            style={{ backgroundColor: theme.headerBg, borderColor: theme.border, color: theme.text }}
            className="w-full max-w-xl rounded-2xl border p-6 shadow-2xl"
          >
            <div className="flex justify-between items-center mb-5">
              <h2 style={{ color: theme.accent }} className="classic text-2xl">
                {rtl ? "المترجم الفوري" : "Instant Translator"}
              </h2>
              <button onClick={() => setTranslateOpen(false)} className="text-xl">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)} className="rounded-lg p-3 text-black bg-white">
                <option value="auto">Auto detect</option>
                <option value="en">English</option>
                <option value="ar">العربية</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
                <option value="es">Español</option>
              </select>
              <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="rounded-lg p-3 text-black bg-white">
                <option value="ar">العربية</option>
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="de">Deutsch</option>
                <option value="es">Español</option>
              </select>
            </div>

            <textarea
              value={translateInput}
              onChange={(e) => setTranslateInput(e.target.value)}
              placeholder="اكتب النص الذي تريد ترجمته..."
              className="w-full min-h-32 rounded-xl p-4 bg-white text-black resize-y"
            />

            <button
              onClick={() => void translateText()}
              disabled={translateLoading || !translateInput.trim()}
              style={{ backgroundColor: theme.btnBg, color: theme.btnText }}
              className="w-full rounded-lg py-3 mt-4 disabled:opacity-50"
            >
              {translateLoading ? "جارٍ الترجمة..." : "ترجم الآن"}
            </button>

            {translateError && <p className="text-red-400 mt-3 text-sm">{translateError}</p>}

            {translatedText && (
              <div style={{ backgroundColor: theme.pageBg, borderColor: theme.border }} className="border rounded-xl p-4 mt-4">
                <p style={{ color: theme.accent }} className="mb-2">الترجمة:</p>
                <p className="whitespace-pre-wrap">{translatedText}</p>
                <button
                  onClick={() => void navigator.clipboard.writeText(translatedText)}
                  style={{ color: theme.accent }}
                  className="text-sm mt-3 underline"
                >
                  نسخ الترجمة
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* HOME */}
      {page === "home" && (
        <section
          className="flex-1 min-h-0 w-full relative overflow-hidden"
          onWheel={(e) => {
            if (readerOpen || shelfCount < 2 || Math.abs(e.deltaY) < 20) return;
            if (Date.now() - wheelAt.current < 700) return;
            wheelAt.current = Date.now();
            goShelf(e.deltaY > 0 ? 1 : -1);
          }}
        >
          <Canvas
            shadows
            camera={{ position: [0, -0.95, 7.6], rotation: [0, 0, 0], fov: 40 }}
            dpr={[1, 1.75]}
            gl={{ antialias: true, alpha: false }}
            onPointerMissed={() => setSelected(null)}
          >
            <LibraryScene
              allBooks={books}
              books={shelfBooks}
              selectedId={selected}
              onSelect={setSelected}
              theme={theme}
              lower={lowerBooks}
              shelf={shelf}
              arrivalId={arrivalId}
              onLower={() => goShelf(1)}
            />
          </Canvas>

          <button
            type="button"
            onClick={() => stepBook(1)}
            style={{ color: theme.accent }}
            className="glass absolute top-1/2 -translate-y-1/2 end-4 w-12 h-12 text-2xl z-20"
          >
            {rtl ? "‹" : "›"}
          </button>
          <button
            type="button"
            onClick={() => stepBook(-1)}
            style={{ color: theme.accent }}
            className="glass absolute top-1/2 -translate-y-1/2 start-4 w-12 h-12 text-2xl z-20"
          >
            {rtl ? "›" : "‹"}
          </button>

          {!selectedBook && (
            <div
              style={{ color: theme.text }}
              className="glass whitespace-nowrap absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-4 px-4 py-2 text-sm z-20"
            >
              <button aria-label={rtl ? "الرف اللي فوق" : "Shelf above"} onClick={() => goShelf(-1)}>▲</button>
              <button onClick={renameShelf} title={rtl ? "تغيير الاسم" : "Rename"}>
                <span dir="auto">{shelfName}</span> ✎
              </button>
              <span style={{ color: theme.accent }} dir="ltr">{shelf + 1} / {shelfCount}</span>
              <button aria-label={rtl ? "الرف اللي تحت" : "Shelf below"} onClick={() => goShelf(1)}>▼</button>
            </div>
          )}

          {selectedBook && (
            <div
              style={{ backgroundColor: theme.headerBg + "b3", borderColor: theme.border }}
              className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[92%] max-w-md border rounded-xl p-4 text-center shadow-2xl backdrop-blur-md z-20"
            >
              <div style={{ color: theme.accent }} className="classic text-xl">{selectedBook.title}</div>
              <p style={{ color: theme.muted }} className="text-xs mt-1">
                {selectedBook.author} · {selectedBook.progress}%
              </p>
              <div className="flex items-center justify-center gap-3 mt-3">
                <button onClick={() => openReader(selectedBook)} style={{ color: theme.accent }} className="glass px-6 py-2.5 text-xs">
                  {rtl ? "اقرأ الكتاب" : "READ BOOK"}
                </button>
                {!BOOKS.some((b) => b.id === selectedBook.id) && (
                  <button onClick={() => void removeBook(selectedBook.id)} className="text-xs px-3 py-2 text-red-500">
                    {rtl ? "حذف" : "Delete"}
                  </button>
                )}
                <button onClick={() => setSelected(null)} style={{ color: theme.muted }} className="text-xs px-3 py-2">
                  {rtl ? "إغلاق" : "Close"}
                </button>
              </div>
            </div>
          )}

          {/* BOOK READER */}
          {readerOpen && selectedBook?.fileUrl && (
            <BookReader
              url={selectedBook.fileUrl}
              title={selectedBook.title}
              rtl={rtl}
              theme={theme}
              addons={addons}
              onClose={() => setReaderOpen(false)}
              onProgress={(progress) =>
                setBooks((prev) => prev.map((b) => (b.id === selectedBook.id ? { ...b, progress } : b)))
              }
            />
          )}
        </section>
      )}

      {/* ADDONS */}
      {page === "addons" && (
        <>
          <section className="max-w-4xl w-full mx-auto px-5 py-14 flex-1">
            <h1 style={{ color: theme.accent }} className="classic text-5xl">
              {rtl ? "إضافات القراءة" : "Reading Add-ons"}
            </h1>
            <div className="grid sm:grid-cols-2 gap-4 mt-8">
              {FEATURES.map(([id, en, ar]) => {
                const on = addons.includes(id);
                return (
                  <div key={id} style={{ backgroundColor: theme.headerBg, borderColor: theme.border }} className="p-6 rounded-xl border">
                    <div className="flex justify-between items-center">
                      <h2 style={{ color: theme.accent }} className="classic text-xl">{rtl ? ar : en}</h2>
                      <button
                        role="switch"
                        aria-checked={on}
                        onClick={() => {
                          const next = on ? addons.filter((x) => x !== id) : [...addons, id];
                          setAddons(next);
                          try {
                            localStorage.setItem("timeless:addons", JSON.stringify(next));
                          } catch {}
                        }}
                        style={{ backgroundColor: on ? theme.btnBg : theme.border }}
                        className={`w-12 h-7 rounded-full p-1 flex ${on ? "justify-end" : "justify-start"}`}
                      >
                        <span className="w-5 h-5 bg-[#f4e6cb] rounded-full" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <footer
            style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
            className="border-t py-4 text-center shrink-0"
          >
            <div style={{ color: theme.accent }} className="classic text-2xl tracking-[.2em]">
              TIMELESS
            </div>
          </footer>
        </>
      )}
    </main>
  );
}