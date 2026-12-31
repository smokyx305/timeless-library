// الشريط العلوي: الشعار والأزرار والثيم واللغة
import type { ThemeConfig, ThemeKey } from "../config/themes";

// الأزرار اللي تظهر فوق. لو تبي زر الإضافات أضف "addons" هنا
const PAGES: Array<"home" | "addons"> = ["home"];

function Chevron({ className }: { className?: string }) {
  return (
    <svg aria-hidden className={className} width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export default function Header({
  theme, setThemeKey, rtl, page, onPage, onHome, onFiles, onSearch, onToggleLang,
}: {
  theme: ThemeConfig;
  setThemeKey: (key: ThemeKey) => void;
  rtl: boolean;
  page: "home" | "addons";
  onPage: (page: "home" | "addons") => void;
  onHome: () => void;
  onFiles: (files: FileList | null) => Promise<void>;
  onSearch: () => void;
  onToggleLang: () => void;
}) {
  // كل الأزرار بنفس اللون والمقاس
  const item = "soft-button px-5 py-2 text-[15px] font-medium cursor-pointer hover:opacity-75";
  // رصاصي مثل الكلام اللي تحت TIMELESS، وأغمق شوي بالأبيض
  const color = {
    color: theme.stone ? "#5f646c" : "#8e939b",
    fontFamily: "'Tajawal', 'Segoe UI', Tahoma, sans-serif",
  };

  return (
    <header
      style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
      className="border-b px-4 md:px-[11%] py-3 flex items-center justify-between gap-3 flex-wrap shrink-0 z-30"
    >
      <link rel="stylesheet" precedence="default"
        href="https://fonts.googleapis.com/css2?family=Tajawal:wght@500&display=swap" />
      {/* الشعار: أسود بالأبيض، وأبيض بالأسود */}
      <button onClick={onHome} className="text-start py-2 cursor-pointer">
        <div style={{ color: theme.stone ? "#000000" : theme.text }} className="classic text-2xl md:text-3xl font-bold tracking-wide">
          TIMELESS
        </div>
        <div className="text-[9px] tracking-[.18em] mt-0.5 text-[#80858d]">READ · LEARN · REMEMBER</div>
      </button>

      {/* الأزرار */}
      <nav className="flex items-center gap-2 flex-wrap">
        {PAGES.map((target) => (
          <button
            key={target}
            onClick={() => onPage(target)}
            style={page === target && theme.stone ? { ...color, backgroundColor: theme.btnBg, color: theme.btnText } : color}
            aria-current={page === target ? "page" : undefined}
            className={item}
          >
            {target === "home" ? (rtl ? "الرئيسية" : "Home") : rtl ? "الإضافات" : "Add-ons"}
          </button>
        ))}

        <label style={color} className={item}>
          {rtl ? "أضف كتابك" : "Add Your Book"}
          <input
            type="file"
            multiple
            accept=".pdf,.epub"
            className="hidden"
            onChange={(e) => {
              const input = e.currentTarget;
              void onFiles(input.files).then(() => (input.value = ""));
            }}
          />
        </label>

        <button onClick={onSearch} style={color} className={item}>
          {rtl ? "بحث" : "Search"}
        </button>
      </nav>

      {/* الثيم واللغة */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* ضغطة تقلب بين الأبيض والأسود */}
        <button
          type="button"
                   onClick={() => setThemeKey(theme.labelEn === "White" ? "slate-gray" : "light-wood")}
          style={color}
          className="soft-button w-11 h-10 grid place-items-center cursor-pointer hover:opacity-75"
          aria-label={rtl ? "تغيير الثيم" : "Toggle theme"}
          title={rtl ? "تغيير الثيم" : "Toggle theme"}
        >
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z" />
          </svg>
        </button>
        <button onClick={onToggleLang} style={color} className={`${item} flex items-center gap-2`}>
          {rtl ? "English" : "عربي"}
          <Chevron />
        </button>
      </div>
    </header>
  );
}