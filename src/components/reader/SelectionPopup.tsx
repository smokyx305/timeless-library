// النافذة الصغيرة اللي تطلع بعد تحديد النص
import type { CSSProperties } from "react";
import { PAPERS, type Paper } from "../../config/papers";
import { speak } from "../../lib/speak";
import type { Mark, Picked } from "../../types";

export default function SelectionPopup({
  picked, paper, btn, rtl, translation, note, setNote,
  canTranslate, canSaveWords, canNote, canSpeak, onSave, onClose,
}: {
  picked: Picked;
  paper: Paper;
  btn: CSSProperties;
  rtl: boolean;
  translation: string;
  note: string;
  setNote: (value: string) => void;
  canTranslate: boolean;
  canSaveWords: boolean;
  canNote: boolean;
  canSpeak: boolean;
  onSave: (kind: Mark["kind"]) => void;
  onClose: () => void;
}) {
  const skin = PAPERS[paper];
  const small = "rounded-lg px-3 py-1.5 text-sm cursor-pointer";

  return (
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
          <button style={btn} className={small} onClick={() => onSave("word")}>
            {rtl ? "حفظ بالقاموس" : "Add to dictionary"}
          </button>
        )}
        {canNote && (
          <button style={btn} className={small} onClick={() => onSave("note")}>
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
        <button className={small} onClick={onClose}>✕</button>
      </div>
    </div>
  );
}
