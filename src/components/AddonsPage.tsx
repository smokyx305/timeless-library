// صفحة الإضافات
import { FEATURES } from "../config/addons";
import type { ThemeConfig } from "../config/themes";

export default function AddonsPage({
  theme, rtl, addons, setAddons,
}: {
  theme: ThemeConfig;
  rtl: boolean;
  addons: string[];
  setAddons: (next: string[]) => void;
}) {
  return (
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

      <footer style={{ backgroundColor: theme.headerBg, borderColor: theme.border }} className="border-t py-4 text-center shrink-0">
        <div style={{ color: theme.accent }} className="classic text-2xl tracking-[.2em]">
          TIMELESS
        </div>
      </footer>
    </>
  );
}
