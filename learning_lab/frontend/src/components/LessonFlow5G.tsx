import { useState } from "react";
import { AlertTriangle, BookOpen, Calculator, CheckCircle2, HelpCircle, LayoutList, Sparkles } from "lucide-react";
import { KaTeXFormula } from "./KaTeXFormula";

export interface Lesson5GSpec {
  intuition: string;
  analogy: string;
  formulaLatex: string;
  symbols: { sym: string; desc: string }[];
  manualSteps: string[];
  repoEvidence: string;
  pitfalls: string[];
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export function LessonFlow5G({ spec }: { spec: Lesson5GSpec }) {
  const [tab, setTab] = useState<"all" | "intuition" | "math" | "practice">("all");
  const [picked, setPicked] = useState<number | null>(null);
  const showAll = tab === "all";

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/55 dark:bg-slate-950/45 p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          {[
            { id: "all", label: "Xem đầy đủ", icon: LayoutList },
            { id: "intuition", label: "1. Bản chất đời thường", icon: BookOpen },
            { id: "math", label: "2. Công thức & Tính tay", icon: Calculator },
            { id: "practice", label: "3. Thực nghiệm, Bẫy & Quiz", icon: HelpCircle },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-[13px] font-semibold transition ${
                  active
                    ? "bg-[#0f4c81] text-white dark:bg-sky-500 dark:text-slate-950 shadow-xs"
                    : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">Học sâu từng bước cho người mới</span>
      </div>

      {(showAll || tab === "intuition") && (
        <div className="space-y-2.5">
          {showAll && (
            <div className="text-xs font-bold uppercase tracking-wider text-[#0f4c81] dark:text-sky-300">
              Phần 1 · Hiểu bản chất đời thường
            </div>
          )}
          <div className="grid gap-3.5 md:grid-cols-2 text-sm">
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wide text-[#0f4c81] dark:text-sky-300">
                Trực giác cốt lõi
              </div>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{spec.intuition}</p>
            </div>
            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-emerald-950/25 p-4 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Ví dụ đời thường
              </div>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{spec.analogy}</p>
            </div>
          </div>
        </div>
      )}

      {(showAll || tab === "math") && (
        <div className={`space-y-4 ${showAll ? "pt-4 border-t border-slate-200/80 dark:border-slate-800" : ""}`}>
          {showAll && (
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Phần 2 · Công thức toán học &amp; Tính tay từng bước
            </div>
          )}
          <KaTeXFormula
            block
            label="Công thức toán học cốt lõi"
            latex={spec.formulaLatex}
            symbols={spec.symbols}
          />

          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              Tính tay từng bước (với số thật của repo)
            </div>
            <ol className="space-y-2.5 text-sm">
              {spec.manualSteps.map((st, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border border-slate-200/70 dark:border-slate-800/80 bg-slate-50/75 dark:bg-slate-950/60 px-3.5 py-2.5"
                >
                  <span className="shrink-0 inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 font-mono text-[11px] font-bold mt-0.5">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="text-slate-800 dark:text-slate-200 leading-relaxed">{st}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {(showAll || tab === "practice") && (
        <div className={`space-y-4 text-sm ${showAll ? "pt-4 border-t border-slate-200/80 dark:border-slate-800" : ""}`}>
          {showAll && (
            <div className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Phần 3 · Bằng chứng thực nghiệm, Bẫy hiểu nhầm &amp; Tự kiểm tra
            </div>
          )}
          <div className="grid gap-3.5 md:grid-cols-2">
            <div className="rounded-xl border border-sky-200/80 dark:border-sky-900 bg-sky-50/45 dark:bg-sky-950/25 p-4 space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wide text-[#0f4c81] dark:text-sky-300">
                Bằng chứng thực nghiệm trên repo
              </div>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{spec.repoEvidence}</p>
            </div>
            <div className="rounded-xl border border-amber-200/80 dark:border-amber-900 bg-amber-50/45 dark:bg-amber-950/25 p-4 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                Lỗi thường gặp &amp; Bẫy hiểu nhầm
              </div>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-200 leading-relaxed">
                {spec.pitfalls.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="font-bold text-slate-900 dark:text-slate-100 leading-snug">
              Câu hỏi kiểm tra nhanh: {spec.quiz.question}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 text-[13.5px]">
              {spec.quiz.options.map((opt, idx) => {
                const isPicked = picked === idx;
                const isRight = idx === spec.quiz.correctIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPicked(idx)}
                    className={`rounded-lg border px-3.5 py-2.5 text-left leading-snug transition ${
                      isPicked
                        ? isRight
                          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold"
                          : "border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200"
                        : "border-slate-200 dark:border-slate-700 hover:border-sky-400"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3 text-[13.5px] text-slate-800 dark:text-slate-200 leading-relaxed">
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    picked === spec.quiz.correctIndex ? "text-emerald-600" : "text-rose-500"
                  }`}
                />
                <div>
                  <strong>{picked === spec.quiz.correctIndex ? "Chính xác! " : "Chưa đúng — "}</strong>
                  {spec.quiz.explanation}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
