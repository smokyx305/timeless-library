// لوحة رفع الكتب (تحت على اليمين)
import type { ThemeConfig } from "../config/siteColors";
import type { Upload } from "../types";

export default function UploadProgress({
  uploads, theme, rtl, onClose,
}: {
  uploads: Upload[];
  theme: ThemeConfig;
  rtl: boolean;
  onClose: () => void;
}) {
  return (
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
        <button aria-label={rtl ? "إغلاق" : "Close"} onClick={onClose}>✕</button>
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
  );
}
