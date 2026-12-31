// المترجم الفوري
import { useState } from "react";
import type { ThemeConfig } from "../config/siteColors";

const LANGUAGES: Array<[string, string]> = [
  ["ar", "العربية"], ["en", "English"], ["fr", "Français"], ["de", "Deutsch"], ["es", "Español"],
];

export default function TranslatorWindow({
  theme, rtl, onClose,
}: {
  theme: ThemeConfig;
  rtl: boolean;
  onClose: () => void;
}) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sourceLang, setSourceLang] = useState("auto");
  const [targetLang, setTargetLang] = useState("ar");

  async function translate() {
    const text = input.trim();
    if (!text) return;
    setLoading(true);
    setError("");
    setResult("");
    try {
      const from = sourceLang !== "auto" ? sourceLang : /[\u0600-\u06FF]/.test(text) ? "ar" : "en";
      const to = from !== targetLang ? targetLang : from === "ar" ? "en" : "ar";
      const response = await fetch(
        "https://api.mymemory.translated.net/get?" +
          new URLSearchParams({ q: text, langpair: `${from}|${to}` })
      );
      if (!response.ok) throw new Error("Translation failed");
      const data = await response.json();
      if (data.responseStatus !== 200) throw new Error("Translation unavailable");
      setResult(data.responseData.translatedText);
    } catch {
      setError(rtl ? "تعذرت الترجمة، حاول مرة أخرى." : "Translation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-4">
      <div
        style={{ backgroundColor: theme.headerBg, borderColor: theme.border, color: theme.text }}
        className="w-full max-w-xl rounded-2xl border p-6 shadow-2xl"
      >
        <div className="flex justify-between items-center mb-5">
          <h2 style={{ color: theme.accent }} className="classic text-2xl">
            {rtl ? "المترجم الفوري" : "Instant Translator"}
          </h2>
          <button onClick={onClose} className="text-xl">✕</button>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <select value={sourceLang} onChange={(e) => setSourceLang(e.target.value)} className="rounded-lg p-3 text-black bg-white">
            <option value="auto">Auto detect</option>
            {LANGUAGES.map(([code, name]) => (
              <option key={code} value={code}>{name}</option>
            ))}
          </select>
          <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="rounded-lg p-3 text-black bg-white">
            {LANGUAGES.map(([code, name]) => (
              <option key={code} value={code}>{name}</option>
            ))}
          </select>
        </div>

        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اكتب النص الذي تريد ترجمته..."
          className="w-full min-h-32 rounded-xl p-4 bg-white text-black resize-y"
        />

        <button
          onClick={() => void translate()}
          disabled={loading || !input.trim()}
          style={{ backgroundColor: theme.btnBg, color: theme.btnText }}
          className="w-full rounded-lg py-3 mt-4 disabled:opacity-50"
        >
          {loading ? "جارٍ الترجمة..." : "ترجم الآن"}
        </button>

        {error && <p className="text-red-400 mt-3 text-sm">{error}</p>}

        {result && (
          <div style={{ backgroundColor: theme.pageBg, borderColor: theme.border }} className="border rounded-xl p-4 mt-4">
            <p style={{ color: theme.accent }} className="mb-2">الترجمة:</p>
            <p className="whitespace-pre-wrap">{result}</p>
            <button
              onClick={() => void navigator.clipboard.writeText(result)}
              style={{ color: theme.accent }}
              className="text-sm mt-3 underline"
            >
              نسخ الترجمة
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
