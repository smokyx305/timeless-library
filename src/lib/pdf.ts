// كل ما يخص ملفات PDF: الفتح والأغلفة وقص الهوامش
import type { Crop } from "../types";

export async function getPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();
  return pdfjs;
}

export async function extractCover(file: File): Promise<string | null> {
  const lower = file.name.toLowerCase();

  if (/\.(png|jpe?g|webp)$/i.test(lower)) {
    return URL.createObjectURL(file);
  }

  try {
    if (lower.endsWith(".pdf")) {
      const pdfjs = await getPdfJs();
      const task = pdfjs.getDocument({
        data: await file.arrayBuffer(),
        wasmUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/wasm/`,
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

export const FULL: Crop = { x: 0, y: 0, w: 1, h: 1 };

// نحسب مكان الكتابة من عدة صفحات حتى يبقى حجم الخط ثابت
export async function findCrop(pdf: any): Promise<Crop> {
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
