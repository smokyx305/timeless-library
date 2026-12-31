// الشريط العلوي: الشعار والأزرار والثيم واللغة
import { THEMES, type ThemeConfig, type ThemeKey } from "../config/siteColors";

// الأزرار اللي تظهر فوق. لو تبي زر الإضافات أضف "addons" هنا
const PAGES: Array<"home" | "addons"> = ["home"];

export default function TopBar({
  theme, themeKey, setThemeKey, rtl, page, onPage, onHome, onFiles, onSearch, onToggleLang,
}: {
  theme: ThemeConfig;
  themeKey: ThemeKey;
  setThemeKey: (key: ThemeKey) => void;
  rtl: boolean;
  page: "home" | "addons";
  onPage: (page: "home" | "addons") => void;
  onHome: () => void;
  onFiles: (files: FileList | null) => Promise<void>;
  onSearch: () => void;
  onToggleLang: () => void;
}) {
  return (
    <header
      style={{ backgroundColor: theme.headerBg, borderColor: theme.border }}
      className="border-b px-4 md:px-8 py-3 flex items-center justify-between gap-3 flex-wrap shrink-0 z-30"
    >
      {/* الشعار */}
      <button onClick={onHome} style={{ color: theme.text }} className="glass text-start px-6 py-2">
        <div style={{ color: theme.accent }} className="classic text-2xl md:text-3xl tracking-[.16em]">
          TIMELESS
        </div>
        <div style={{ color: theme.muted }} className="text-[8px] tracking-[.3em] mt-1">
          READ · LEARN · REMEMBER
        </div>
      </button>

      {/* الأزرار */}
      <nav className="flex items-center gap-2 flex-wrap">
        {PAGES.map((target) => (
          <button
            key={target}
            onClick={() => onPage(target)}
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
              void onFiles(input.files).then(() => (input.value = ""));
            }}
          />
        </label>

        <button onClick={onSearch} style={{ color: theme.muted }} className="glass px-4 py-2 text-sm hover:opacity-75">
          {rtl ? "بحث" : "Search"}
        </button>
      </nav>

      {/* الثيم واللغة */}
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
        <button onClick={onToggleLang} style={{ color: theme.accent }} className="glass px-4 py-2 text-xs">
          {rtl ? "English" : "عربي"}
        </button>
      </div>
    </header>
  );
}
