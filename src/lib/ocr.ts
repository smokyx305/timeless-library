// قراءة كلمات الصفحة من صورتها (مكتبة Tesseract)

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

export async function readWords(canvas: HTMLCanvasElement, lang: string) {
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

export type Word = Awaited<ReturnType<typeof readWords>>[number];
