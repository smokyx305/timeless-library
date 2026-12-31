// ثيمات الورق داخل القارئ

export type Paper = "classic" | "old" | "clean" | "night";

export const PAPERS: Record<
  Paper,
  { ar: string; en: string; bg: string; ink: string; btn: string; dark?: boolean }
> = {
  classic: { ar: "كلاسيكي", en: "Classic", bg: "#f3e9d2", ink: "#3a2a18", btn: "#7c5a34" },
  old: { ar: "أصفر قديم", en: "Old yellow", bg: "#dfc27d", ink: "#3d2508", btn: "#6e4a1c" },
  clean: { ar: "مرتب", en: "Clean", bg: "#ffffff", ink: "#222222", btn: "#333333" },
  night: { ar: "ليلي", en: "Night", bg: "#161616", ink: "#dddddd", btn: "#3a3a3a", dark: true },
};

export function drawPaper(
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
