// قاموس الكتاب وملاحظاته
import { PAPERS, type Paper } from "../../config/papers";
import type { Mark } from "../../types";

export default function Dictionary({
  marks, paper, rtl, onOpen, onDelete, onClose,
}: {
  marks: Mark[];
  paper: Paper;
  rtl: boolean;
  onOpen: (page: number) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const skin = PAPERS[paper];

  return (
    <div
      className="absolute z-40 top-16 bottom-20 end-3 w-80 max-w-[90%] overflow-auto rounded-xl border p-3 shadow-2xl text-sm"
      style={{ backgroundColor: skin.bg, borderColor: skin.btn, color: skin.ink }}
    >
      <div className="flex justify-between items-center mb-2">
        <strong>{rtl ? "قاموس الكتاب" : "Book dictionary"}</strong>
        <button onClick={onClose}>✕</button>
      </div>
      {!marks.length && (
        <p className="py-4">
          {rtl ? "حدد نص من الكتاب واحفظه، ويطلع لك هنا." : "Select text in the book and save it to see it here."}
        </p>
      )}
      {[...marks]
        .sort((x, y) => x.page - y.page)
        .map((m) => (
          <div key={m.id} className="flex gap-2 border-t py-2" style={{ borderColor: skin.btn + "55" }}>
            <button className="flex-1 text-start hover:opacity-70" onClick={() => onOpen(m.page)}>
              <div dir="auto" className="font-semibold">{m.text}</div>
              {m.translation && <div dir="auto">{m.translation}</div>}
              {m.note && <div dir="auto" className="italic">{m.note}</div>}
              <div className="opacity-60 text-xs">
                {m.kind === "note" ? (rtl ? "ملاحظة" : "Note") : rtl ? "قاموس" : "Word"}
                {" · "}
                {rtl ? `صفحة ${m.page + 1}` : `Page ${m.page + 1}`}
              </div>
            </button>
            <button aria-label={rtl ? "حذف" : "Delete"} onClick={() => onDelete(m.id)}>✕</button>
          </div>
        ))}
    </div>
  );
}
