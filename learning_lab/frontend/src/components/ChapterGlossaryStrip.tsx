import { useEffect, useState } from "react";
import { AlertTriangle, BookOpen, ChevronDown, ChevronUp, Code2, Lightbulb, Sparkles } from "lucide-react";
import { getTermsByChapter, GLOSSARY_ENTRIES } from "../data/glossary";
import { KaTeXFormula } from "./KaTeXFormula";

export function ChapterGlossaryStrip({
  chapterId,
  onOpenFullGlossary,
}: {
  chapterId: string;
  onOpenFullGlossary: () => void;
}) {
  const terms = getTermsByChapter(chapterId);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(null);
  }, [chapterId]);

  if (terms.length === 0) return null;

  const active = terms.find((t) => t.id === selectedId) ?? null;

  return (
    <section
      aria-label="Thuật ngữ trọng tâm của chương"
      className="rounded-2xl border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#0f4c81] dark:text-sky-300">
          <BookOpen className="h-4 w-4 shrink-0" />
          <span>Thuật ngữ trọng tâm chương này ({terms.length} mục) — Bấm vào thẻ để xem giải thích 6 lớp</span>
        </div>
        <button
          type="button"
          onClick={onOpenFullGlossary}
          className="inline-flex items-center gap-1 rounded-lg border border-sky-300/80 dark:border-sky-800 bg-white/80 dark:bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-[#0f4c81] dark:text-sky-300 hover:bg-sky-100/70 dark:hover:bg-sky-900/50 transition"
        >
          Mở Từ điển đầy đủ ({GLOSSARY_ENTRIES.length} mục) →
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {terms.map((t) => {
          const isOpen = selectedId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSelectedId(isOpen ? null : t.id)}
              aria-expanded={isOpen}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                isOpen
                  ? "border-[#0f4c81] bg-[#0f4c81] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950 shadow-xs"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-sky-400"
              }`}
            >
              <span>{t.term}</span>
              {isOpen ? <ChevronUp className="h-3.5 w-3.5 shrink-0" /> : <ChevronDown className="h-3.5 w-3.5 shrink-0" />}
            </button>
          );
        })}
      </div>

      {active && (
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/90 p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-[#0f4c81] dark:text-sky-300">{active.term}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{active.viTitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Thu gọn ✕
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2 text-[13px] leading-relaxed">
            <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
                <Sparkles className="h-3.5 w-3.5 text-[#0f4c81] dark:text-sky-400" />
                1. Hiểu nhanh bằng lời thường
              </div>
              <p className="text-slate-700 dark:text-slate-300">{active.plain}</p>
            </div>

            <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 p-3.5 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                <Lightbulb className="h-3.5 w-3.5" />
                2. Ví dụ đời thường dễ nhớ
              </div>
              <p className="text-slate-700 dark:text-slate-300">{active.analogy}</p>
            </div>
          </div>

          {active.formulaLatex && (
            <KaTeXFormula label="3. Công thức toán học" latex={active.formulaLatex} block />
          )}

          <div className="grid gap-3 md:grid-cols-2 text-[13px] leading-relaxed">
            <div className="rounded-lg border border-sky-200/70 dark:border-sky-900/50 bg-sky-50/50 dark:bg-sky-950/20 p-3 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-[#0f4c81] dark:text-sky-300">
                <Code2 className="h-3.5 w-3.5" />
                {active.formulaLatex ? "4" : "3"}. Nằm ở đâu trong repo này?
              </div>
              <p className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">{active.inThisRepo}</p>
            </div>

            <div className="rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 space-y-1">
              <div className="inline-flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                {active.formulaLatex ? "5" : "4"}. Lỗi người mới rất hay nhầm
              </div>
              <p className="text-slate-700 dark:text-slate-300">{active.commonMistake}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
