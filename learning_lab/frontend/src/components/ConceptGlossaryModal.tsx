import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BookOpen, Code2, Lightbulb, Search, X } from "lucide-react";
import { GLOSSARY_CATEGORIES, GLOSSARY_ENTRIES, type GlossaryCategory } from "../data/glossary";
import { KaTeXFormula } from "./KaTeXFormula";

export function ConceptGlossaryModal({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (ch: string) => void;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<GlossaryCategory | "all">("all");

  useEffect(() => {
    if (!open) return;
    const dialog = document.querySelector('[role="dialog"]');
    const previous = document.activeElement;
    dialog?.querySelector("input")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !dialog) return;
      const elements = dialog.querySelectorAll<HTMLElement>("button:not(:disabled), input");
      const first = elements[0], last = elements[elements.length - 1];
      if (document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((t) => {
      if (cat !== "all" && t.category !== cat) return false;
      if (!term) return true;
      return (
        t.term.toLowerCase().includes(term) ||
        t.viTitle.toLowerCase().includes(term) ||
        t.plain.toLowerCase().includes(term) ||
        t.analogy.toLowerCase().includes(term) ||
        t.inThisRepo.toLowerCase().includes(term)
      );
    });
  }, [q, cat]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Từ điển thuật ngữ 5G NR và Deep Learning"
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex items-center gap-2 font-bold text-sm">
            <BookOpen className="h-4 w-4 text-[#0f4c81] dark:text-sky-400" />
            Từ điển 5G NR &amp; Deep Learning ({filtered.length}/{GLOSSARY_ENTRIES.length} thuật ngữ)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onNavigate("ch09");
                onClose();
              }}
              className="rounded-lg bg-sky-50 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 px-2.5 py-1 text-[11px] font-semibold text-[#0f4c81] dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900"
            >
              Mở trang Từ điển đầy đủ (Ch09) →
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm thuật ngữ (OFDM, DM-RS, LS, Residual, Conv2d, Self-Attention, BLER, MIMO, ONNX, O-RAN...)"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {GLOSSARY_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition ${
                  cat === c.id
                    ? "bg-[#0f4c81] text-white border-[#0f4c81] dark:bg-sky-500 dark:text-slate-950 dark:border-sky-500"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-400"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-[13px]">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-[#0f4c81] dark:text-sky-300">{t.term}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.viTitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(t.chapter);
                    onClose();
                  }}
                  className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-mono text-[10px] font-semibold hover:bg-sky-100 dark:hover:bg-sky-900 shrink-0"
                >
                  Học tại {t.chapter.toUpperCase()} →
                </button>
              </div>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{t.plain}</p>
              <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-slate-700 dark:text-slate-300 flex gap-2">
                <Lightbulb className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span><strong className="text-emerald-800 dark:text-emerald-300">Ví dụ:</strong> {t.analogy}</span>
              </div>
              {t.formulaLatex && (
                <KaTeXFormula block label="Công thức chuẩn" latex={t.formulaLatex} />
              )}
              <div className="grid gap-2 sm:grid-cols-2 pt-0.5">
                <div className="rounded-lg bg-sky-50/60 dark:bg-sky-950/20 px-2.5 py-1.5 text-[11px] font-mono text-slate-700 dark:text-slate-300 flex gap-1.5">
                  <Code2 className="h-3.5 w-3.5 text-[#0f4c81] dark:text-sky-400 shrink-0 mt-0.5" />
                  <span>{t.inThisRepo}</span>
                </div>
                <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/20 px-2.5 py-1.5 text-[11px] text-slate-700 dark:text-slate-300 flex gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{t.commonMistake}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
