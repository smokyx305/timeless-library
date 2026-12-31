// رسم غلاف الكتاب وخشب الرف
import * as THREE from "three";
import { COVER_FONT } from "../../config/fonts";
import type { BookItem } from "../../types";

export function makeCoverTex(book: BookItem): THREE.CanvasTexture {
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
  ctx.font = `bold 54px ${COVER_FONT}`;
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

  ctx.font = `italic 30px ${COVER_FONT}`;
  ctx.fillText(book.author, 262, 650, 370);

  texture.needsUpdate = true;
  return texture;
}

export function makeWoodTex(baseColor: string): THREE.CanvasTexture {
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

// سطح الرف: خشب للثيم الأسود وحجر فاتح للأبيض
export function makeShelfTex(baseColor: string, part: "top" | "face", stone: boolean): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (!ctx) return texture;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 2048, 128);
  let seed = part === "top" ? 7 : 23;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (stone) {
    for (let i = 0; i < 2600; i += 1) {
      ctx.fillStyle = rand() > 0.5 ? "rgba(70,75,80,0.09)" : "rgba(255,255,255,0.22)";
      ctx.fillRect(rand() * 2048, rand() * 128, 2 + rand() * 5, 1 + rand() * 4);
    }
    ctx.fillStyle = part === "top" ? "rgba(255,255,255,0.3)" : "rgba(40,45,55,0.1)";
    ctx.fillRect(0, 0, 2048, 128);
  } else {
    // عروق الخشب
    for (let i = 0; i < 420; i += 1) {
      const x = rand() * 2300 - 250;
      const y = rand() * 128;
      const length = 120 + rand() * 600;
      ctx.strokeStyle =
        rand() > 0.35
                  ? `rgba(0,0,0,${0.15 + rand() * 0.35})`
                   : `rgba(255,255,255,${0.03 + rand() * 0.09})`;
      ctx.lineWidth = 0.6 + rand() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + length / 3, y + rand() * 7 - 3, x + (length * 2) / 3, y + rand() * 7 - 3, x + length, y);
      ctx.stroke();
    }
       ctx.fillStyle = part === "top" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.3)";
    ctx.fillRect(0, 0, 2048, 128);
  }
  texture.needsUpdate = true;
  return texture;
}

// بقعة ناعمة: للإضاءة ولظل الكتب
export function makeGlowTex(color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!ctx) return texture;

  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, `${color}ff`);
  gradient.addColorStop(0.5, `${color}80`);
  gradient.addColorStop(1, `${color}00`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  texture.needsUpdate = true;
  return texture;
}

// ظل ناعم تحت الرف: يخف لتحت وعلى الأطراف
export function makeFadeTex(color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!ctx) return texture;

  ctx.filter = "blur(14px)";
  ctx.fillStyle = color;
  ctx.fillRect(36, -30, 440, 74);
  texture.needsUpdate = true;
  return texture;
}

// حواف الورق: خطوط رفيعة
export function makePagesTex(direction: "vertical" | "horizontal"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (!ctx) return texture;

  ctx.fillStyle = "#e9dfc9";
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 4; i < 128; i += 16) {
    ctx.fillStyle = "rgba(110,85,50,0.16)";
    if (direction === "vertical") ctx.fillRect(i, 0, 3, 128);
    else ctx.fillRect(0, i, 128, 3);
  }
  texture.needsUpdate = true;
  return texture;
}

// كعب الكتاب: اسمه مكتوب بالطول مع خطين مذهبين
export function makeSpineTex(title: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (!ctx) return texture;

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 512);
  ctx.fillStyle = "#d3b47c";
  [22, 32, 476, 486].forEach((y) => ctx.fillRect(0, y, 128, 4));

  ctx.translate(64, 256);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = /[\u0600-\u06FF]/.test(title) ? "rtl" : "ltr";
  ctx.font = `bold 46px ${COVER_FONT}`;
  let text = title.replace(/[_-]+/g, " ");
  if (ctx.measureText(text).width > 400) {
    while (text.length > 1 && ctx.measureText(`${text}…`).width > 400) text = text.slice(0, -1);
    text = `${text.trim()}…`;
  }
  ctx.fillStyle = "#f6ead0";
  ctx.fillText(text, 0, 0);
  texture.needsUpdate = true;
  return texture;
}

// متوسط لون الغلاف، غامق شوي عشان تبان الكتابة
export function spineColorFrom(image: CanvasImageSource, fallback: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return fallback;
  ctx.drawImage(image, 0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((v) => Math.round(v * 0.55).toString(16).padStart(2, "0")).join("")}`;
}
